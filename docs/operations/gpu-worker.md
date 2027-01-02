# GPU-server (services/gpu-worker)

PolyPlans egen GPU-server laver plantegning og 3D fra optagelser, skriver indtalte noter som tekst og laver søgning på betydning i opgaver. Den kører hos en europæisk udbyder, så data bliver i EU. Lovable Cloud har ingen GPU, derfor en separat server.

Intet her er udrullet. Edge functions og SQL ligger under `supabase/staged/` og udrulles manuelt efter gennemgang.

## Hvad den gør

| Endpoint | Hvem kalder | Hvad |
|---|---|---|
| `GET /health` | alle (ingen hemmelighed) | `{ok, gpu, faceBlur, queue}` |
| `POST /jobs` | `p360-capture` | Optagelse → sløring → geometri → plantegning og/eller 3D-model. Svar kommer tilbage til `p360-capture` (`result`). |
| `POST /transcribe` | `polyplan-ai` | Lyd → dansk tekst (Røst). Lyden ligger kun i en midlertidig fil under kørslen. |
| `POST /embed` | `polyplan-ai` | Tekster → vektorer (384 tal) til søgning på betydning. |

Alle kald undtagen `/health` kræver `Authorization: Bearer <WORKER_TOKEN>`.

### Optagelser, trin for trin

1. **Hent** filerne med de signerede links, som `p360-capture` sender. Kun links til PolyPlans Supabase Storage accepteres, og svaret må kun sendes til PolyPlans edge functions.
2. **Slør** altid først: ansigter og nummerplader (EgoBlur), personer (RT-DETRv2 finder dem, SAM 2.1 tegner omridset) og skærme (tv, bærbar, telefon). Job, hvor sløring ikke er første trin, afvises. Uden EgoBlur-ansigtsmodellen tager serveren slet ikke imod optagelser (`503 face_blur_missing`); de bliver liggende som "Venter på behandling" og sendes igen af `sweep`.
3. **Geometri** med MapAnything (Apache-udgaven). AR-optagelser fra Android bruger telefonens egne positioner og dybde i meter; video fra iPhone bruger kun billederne. Video kan i stedet køre med Depth Anything 3 (`VIDEO_GEOMETRY=da3`, se nedenfor).
4. **Plantegning** (`worker/floorplan.py`): gulv, vægge, rum langs gangvejen ("Nyt rum"-mærker), døre og loftshøjde. Er der skrevet ét kendt mål (fx dørbredde), skaleres planen, hvis målet passer nogenlunde. Planen er altid "ikke målfast"; `p360-capture` sætter det på serveren.
5. **3D-model** som punktsky (GLB), uploadet direkte til `p360/captures/<id>/model.glb` med et signeret upload-link.
6. **Ryd op:** arbejdsmappen slettes efter hvert job, også ved fejl. `p360-capture` sletter den rå optagelse, når alt bestilt er lavet.

## Modeller og licenser

Kun modeller, der må bruges kommercielt:

| Model | Brug | Licens |
|---|---|---|
| EgoBlur (Meta, projectaria.com) | ansigter, nummerplader | Apache 2.0 |
| `PekingU/rtdetr_v2_r18vd` | personer og skærme | Apache 2.0 |
| `facebook/sam2.1-hiera-large` | omrids af personer | Apache 2.0 |
| `facebook/map-anything-apache` | geometri | Apache 2.0 |
| `CoRal-project/roest-v3-whisper-1.5b` | dansk tale til tekst | tilpasset OpenRAIL: erhverv tilladt, ikke stemmesyntese eller biometrisk identifikation |
| `intfloat/multilingual-e5-small` | søgning på betydning | MIT |
| `depth-anything/DA3-BASE` | iPhone-video: dybde og kameraets vej (kun med `VIDEO_GEOMETRY=da3`) | Apache 2.0 |
| `depth-anything/DA3METRIC-LARGE` | iPhone-video: målestok i meter (kun med `VIDEO_GEOMETRY=da3`) | Apache 2.0 |

Brug **ikke** `facebook/map-anything` (uden `-apache`), SpatialLM eller Depth Anything 3 Large/Giant/Nested (DA3-LARGE, DA3-GIANT, DA3NESTED): de er CC BY-NC (ikke kommercielt). Se også projektdokumentet "huggingface-modeller".

## Miljøvariabler

| Navn | Krævet | Indhold |
|---|---|---|
| `WORKER_TOKEN` | ja | Lang tilfældig nøgle. Samme værdi som Supabase-secret `GPU_WORKER_TOKEN`. |
| `CAPTURE_CALLBACK_SECRET` | ja | Samme værdi som Supabase-secret `CAPTURE_CALLBACK_SECRET`. |
| `SUPABASE_URL` | ja | `https://cyuyrpwtkljfiqwgasmn.supabase.co`. Bestemmer, hvor der må hentes fra og svares til. |
| `EGOBLUR_FACE_MODEL` | ja | `/models/egoblur/ego_blur_face.jit` |
| `EGOBLUR_LP_MODEL` | anbefalet | `/models/egoblur/ego_blur_lp.jit` |
| `HF_HOME` | sat i Dockerfile | `/models/hf` |
| `MAX_FRAMES` | nej | Højst antal billeder pr. optagelse (160). |
| `WORK_DIR` | nej | Midlertidig mappe (`/tmp/polyplan-jobs`). |
| `VIDEO_GEOMETRY` | nej | `mapanything` (standard) eller `da3` til iPhone-video. AR fra Android bruger altid MapAnything og telefonens egne mål. |

Ingen hemmelighed må stå i koden, i Docker-billedet eller i chatten. Lav nøglerne på serveren, fx `openssl rand -hex 32`, og skriv dem direkte ind i serverens miljø og i Supabase → Edge Functions → Secrets.

## Udrulning hos Elastx (Stockholm)

1. **Bestil** en GPU-maskine hos Elastx (OpenStack, Stockholm). 1 × NVIDIA L4 eller L40S med 24–48 GB grafikhukommelse er nok. Ubuntu 24.04, NVIDIA-driver og Docker med NVIDIA Container Toolkit.
2. **Databehandleraftale:** få Elastx' databehandleraftale underskrevet (GDPR art. 28), og skriv serveren ind i Polygons fortegnelse.
3. **Byg billedet** på maskinen:
   ```bash
   git clone <repo> && cd pdk12-ugeplan/services/gpu-worker
   docker build -t polyplan-gpu .
   docker volume create polyplan-models
   docker run --rm -v polyplan-models:/models polyplan-gpu python -m scripts.download_models
   ```
4. **EgoBlur:** hent `ego_blur_face.jit` og `ego_blur_lp.jit` fra Metas side på projectaria.com, og læg dem i volumen under `/models/egoblur/`.
5. **Start:**
   ```bash
   docker run -d --restart unless-stopped --gpus all -p 127.0.0.1:8080:8080 \
     -v polyplan-models:/models --env-file /etc/polyplan-gpu.env --name polyplan-gpu polyplan-gpu
   ```
   `/etc/polyplan-gpu.env` (kun læsbar for root) indeholder variablerne ovenfor.
6. **HTTPS foran:** Caddy eller nginx med et certifikat på fx `gpu.polyplan.dk`, der sender videre til `127.0.0.1:8080`. Åbn kun port 443 i firewallen.
7. **Tjek:** `curl https://gpu.polyplan.dk/health` skal give `"ok": true, "gpu": true, "faceBlur": true`.

## MapAnything eller Depth Anything 3 til iPhone-video

iPhone kan ikke AR i browseren, så planen fra en iPhone-video regnes kun ud fra billederne. Der er to muligheder:

- **MapAnything** (standard): én model, der giver punkter i meter direkte.
- **Depth Anything 3** (`VIDEO_GEOMETRY=da3`): DA3-BASE finder dybde og kameraets vej, og DA3METRIC-LARGE sætter målestokken i meter. Det er samme fremgangsmåde som DA3's egen "Nested"-model, der ikke må bruges, fordi den er CC BY-NC.

Sådan vælges: optag de samme tre rum med en iPhone, kør dem med hver indstilling, og mål rummene med laser. Brug den, der rammer tættest. Svaret til PolyPlan har `stats.geometry` (`mapanything` eller `da3`) og ved DA3 `stats.da3Scale`, så resultaterne kan holdes adskilt. `/health` viser den aktive indstilling som `videoGeometry`. Skift ved at rette `VIDEO_GEOMETRY` i `/etc/polyplan-gpu.env` og genstarte containeren. Planen er "ikke målfast" uanset valget; et kendt mål (fx dørbredde) gør den mere præcis.

## Slå til i PolyPlan

1. Supabase → Edge Functions → Secrets: `GPU_WORKER_URL=https://gpu.polyplan.dk`, `GPU_WORKER_TOKEN`, `CAPTURE_CALLBACK_SECRET`, `AI_CRON_SECRET`.
2. Optagelser: kør `supabase/staged/sql/010_p360_captures.sql`, udrul `p360-capture`.
3. Indtaling og søgning: kør `supabase/staged/sql/011_ai_search.sql`, udrul `polyplan-ai`, læg `AI_CRON_SECRET` i Vault og planlæg indekseringen (nederst i 011-filen).
4. Knapperne "Indtal" og gruppen "Lignende opgaver" i hurtigsøgningen (Ctrl/⌘ + K) vises først, når `polyplan-ai` svarer, at GPU-serveren kører.

Rollback: stop containeren eller fjern `GPU_WORKER_URL`. PolyPlan skjuler så funktionerne igen, og optagelser venter.

## Test

```bash
cd services/gpu-worker
pip install -r requirements-test.txt
python -m pytest -q tests
```

Testene kører uden GPU og uden modeller (syntetiske lejligheder, falske modeller) og køres også i CI.
