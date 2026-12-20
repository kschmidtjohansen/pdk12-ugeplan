# 3D-scanninger (Polygon 360-rundvisninger)

Status: **STAGED – den del, der rører databasen, er ikke live.** Siden ligger i `public/3d/index.html` og
bliver publiceret med appen. Den viser kun login, indtil SQL'en nedenfor er kørt. Menupunktet
"3D-scanninger" i sidemenuen er skjult, indtil SQL'en er kørt og brugeren har adgang.

## Hvad er det

- 360-rundvisninger fra GoPro MAX-optagelser. Rundvisningerne er inddelt i afdelinger og har status.
- Medarbejdere kan dele en rundvisning med forsikringsselskabet som et link, der kun kan vises.
- Siden er én selvstændig HTML-fil uden byggetrin, så den rører ikke React-appen.
- Den bruger den samme Supabase-klientversion (2.112.4) og den samme session som PolyPlan. "Husk mig" gælder også her.
- **Login:** samme konto som i PolyPlan. Siden har ingen kontooprettelse. "Glemt adgangskode" sender videre til `/login`.

## Adgang

Adgangen følger rollerne i `user_roles`, som kun bliver læst, aldrig ændret. Standardoversættelsen er:

| PolyPlan-rolle | 3D-adgang |
|---|---|
| super_admin, administrator | Administrator (indstillinger, afdelinger, brugere) |
| skadeleder, fugttekniker | Redaktør (oprette, rette, dele) |
| servicemedarbejder | Læser |
| vikar | Ingen |

- Oversættelsen kan ændres på 3D-siden under Indstillinger → Roller fra PolyPlan.
- Enkelte personer kan få en højere rolle direkte. Den højeste rolle gælder.
- Profiler med status `inactive`/`terminated`, profiler med en udløbet `expires_at` og demo-profiler (`is_demo`) har aldrig adgang. super_admin har det altid.
- Forsikringslinks bruger Edge Function `p360-link`. Den slår kun linkets token op og returnerer tidsbegrænsede billed-URL'er (12 t). Den træffer ingen rollebeslutninger.

## Filer

- `public/3d/index.html`: appen. Den bygges i Polygon 360-projektet og kopieres hertil; ret den ikke i hånden.
- `src/hooks/useScanAccess.ts` (+ test): skjuler eller viser menupunktet via `p360_role()`. Den læser kun.
- `src/components/Layout/AppSidebar.tsx`: menupunktet.
- `supabase/staged/sql/002_polygon_360.sql`:
  - Nye tabeller `p360_*`, nye funktioner `p360_*`, RLS på alle nye tabeller.
  - En privat bucket `p360` og storage-policies, der kun gælder den bucket.
  - Én transaktion. Kan køres igen.
- `supabase/staged/sql/002_polygon_360_rollback.sql`: fjerner det hele igen.
- `supabase/staged/functions/p360-link/index.ts`: linkfunktionen. Den ligger under staged og bliver derfor ikke auto-deployet.

## Sådan sættes det live

1. **Backup.** Tag en backup (Supabase → Database → Backups).
2. **Kør SQL'en.** I Supabase → SQL Editor: kør `002_polygon_360.sql`. Det sidste resultat skal vise `user_roles`.
3. **Deploy linkfunktionen.** I Supabase → Edge Functions → Deploy new function:
   - Navn `p360-link`, indhold fra `supabase/staged/functions/p360-link/index.ts`.
   - Slå **"Enforce JWT verification" fra**. Funktionen skal kunne kaldes af forsikringsselskaber uden login; den kræver i stedet et ukendeligt token på 24 tegn.
4. **Test.** Log ind i PolyPlan som administrator. Menupunktet "3D-scanninger" vises. Tjek Indstillinger → Roller fra PolyPlan.
5. **Flyt eksisterende rundvisninger.** På den gamle Claude-side: Del → Fil til forsikring. Brug derefter Importér på 3D-siden.

## Fortryd

Kør `002_polygon_360_rollback.sql`. Tøm og slet derefter bucket'en `p360` under Storage, og slet funktionen `p360-link`.
Menupunktet forsvinder af sig selv. Fjern `public/3d/` for at fjerne siden helt.

## Automatisk plantegning (AI)

- **Hvor:** Redigér → Plantegning → Automatisk → "Lav plantegning automatisk". Kun redaktører kan bruge den.
- **Hvad AI gør:**
  - Rumanalyse pr. billede: rumtype, gulvhjørner, indhold, trapper og etage. Kun hvis scenen ikke allerede er analyseret, og eksisterende omrids overskrives ikke.
  - Én analyse pr. par af billeder i optagerækkefølge, der lægger gulvringe begge veje, hvis de mangler.
  - Bagefter placeres rummene ud fra ringene.
- **Funktion:** `supabase/functions/p360-ai`, udrulles af Lovable ved merge (`verify_jwt = true`). Den kalder `p360_can_edit()` med brugerens JWT og bruger `LOVABLE_API_KEY`. Model: secret `P360_AI_MODEL`, ellers `openai/gpt-6-astra`.
- **Nøjagtighed:** mål, hjørner og ringe er forslag. Ret dem i 360-visningen ("Tegn igen", træk ringen) og i plantegningen ("Placér ud fra ringene").
- **Kildekode:** `public/3d/index.html` bygges uden for repoet. Lovables direkte ændringer i filen flettes ind ved hver ny version, og `#p3-bundle` genopbygges som gyldig JSON.

## Arkiv

- **Arkivér** flytter en rundvisning til Arkiv (feltet `archAt` i tour-dokumentet). Den kan gendannes i 3 dage (`KEEP_DAYS` i siden).
- **Sletning:** efter 3 dage slettes rundvisningen med scener, billeder og links. Det sker i browseren, næste gang en bruger med redaktøradgang åbner oversigten. Der kører intet job på serveren.
- **Slet nu** findes kun på arkiverede rundvisninger.

## Gulvringe på nye rundvisninger

- En scene uden forbindelser viser automatiske ringe til næste og forrige scene (foran og bag startretningen). De er ikke gemt i databasen.
- Når en redaktør trækker eller åbner en automatisk ring, bliver den en almindelig, gemt forbindelse.
- "Forbind scenerne automatisk" (AI, `p360-ai`) lægger ringe, der peger den rigtige vej.

## 3D-scan fra telefon (LiDAR)

- **Sådan:** scan med en LiDAR-app på iPhone Pro/iPad Pro (fx Scaniverse eller Polycam), eksportér som **GLB**, og vælg filen under Tilføj billeder → "Vælg 3D-scan (.glb)".
- **Hvorfor en app:** Safari på iPhone giver ikke hjemmesider adgang til LiDAR-sensoren.
- **Lagring:** filen gemmes i bucket `p360` som `.glb` (scene med `kind: 'model'`). Projektets filgrænse i Supabase gælder (Storage → Settings).
- **Visning:** 3D, Plan (set ovenfra med snit) og Mål i meter. Mål gemmes i `measures3`.
- **Deling:** virker i links til forsikringen (`p360-link` signerer filen). Er ikke med i "Fil til forsikring".
- **Ikke understøttet:** Draco-/meshopt-komprimeret GLB, USDZ, OBJ, PLY, punktskyer og splats.

## Plantegning fra LiDAR-scan

- **Sådan:**
  1. Scan hver etage med en LiDAR-app, fx Polycam Room/LiDAR eller Scaniverse, og eksportér som GLB.
  2. Tilføj billeder → "Vælg 3D-scan (.glb)".
  3. Plantegning → "Fra 3D-scan" → "Lav plantegning".
- **Resultat:** gemmes i `tour.plan.scans[sceneId]` = `{ level, cut, walls (polylinjer i m), rooms [{x, y, area, w, h, box}], bbox }`. Visningen bruger `plan.mode = 'scan'`.
- **Billeder:** et 360-billedes position på tegningen er `scene.spot = {x, y, rot}`.
- **Ringe:** "Lav ringe ud fra plantegningen" laver ringe med `by: 'plan'` og erstatter AI-ringe mellem placerede billeder. Ringe, man selv har sat, bliver stående. Mangler et billede retning, findes den ud fra de gamle ringe, når det er muligt.
- **Nøjagtighed:** testet på en syntetisk scanning af et hus på 6,86 × 6,65 m med rum ned til ca. 5 % fra de rigtige m². Stuer og køkkener med åben forbindelse bliver ét rum.


## Præcise hjørner fra 360-billeder

Dette findes i "Ret hjørner".

- **Lup:** når man trækker et hjørne, viser en lup billedet forstørret 5×, så hjørnet kan sættes på den præcise pixel.
- **Ovenfra-billede:** panelet viser gulvet (eller loftet) set ovenfra i målestok, med rummets omrids. Lige vægge ser lige ud, så skæve hjørner er nemme at se.
- **Gulv/Loft:** er gulvet dækket af møbler, kan hjørnerne i stedet sættes, hvor væggene møder loftet. Det kræver rumhøjden (`scene.roomHeight`, ellers `tour.roomHeight`, ellers 2,50 m).
- **Find kanterne:** `P360.snapOutline` finder vægge ved gulv og loft. Hver væg tilpasses som en ret linje gennem mange kantpunkter, og hjørnerne bliver, hvor nabovæggene krydser hinanden.
  - Vægge, der ses både ved gulv og loft, giver også rumhøjden.
  - Vægge uden tydelig kant bliver stående, og man får besked om, hvilke vægge der skal rettes i hånden.
  - Under "Ret hjørnerne nu?" efter AI-plantegningen køres det automatisk én gang pr. rum (±15 cm omkring AI's gæt).
- **Kendt mål:** man vælger en væg og skriver dens rigtige længde i cm. Kamerahøjden (`tour.camHeight`) rettes, så alle rum i sagen får samme skala.
  - Det gemmes som `tour.calib = { len, scene, at }`.
  - Ændrer man kamerahøjden i hånden, fjernes kalibreringen.
- **Nøjagtighed:** panelet viser ± pr. rum: billedets pixelstørrelse på gulvet ved det fjerneste hjørne plus skalausikkerhed. Den er 3 % uden kendt mål og 0,4 % med.
  - Et billede på 5760 px med kendt mål giver ca. ±1–2 cm på vægge op til 3 m.
  - Et billede på 2576 px giver det dobbelte.
- **Begrænsning:** på testbillederne ("Test") fandt "Find kanterne" kun en del af væggene automatisk, fordi gulvkanterne var skjult af møbler, og cremefarvede vægge mødte et cremefarvet loft. Resten skal sættes med luppen.
  - Der er endnu ingen sammenlægning af flere billeder fra samme rum.

## Ét rum i flere billeder

- **Hvad:** er et rum fotograferet fra flere steder, samler "Saml billeder (n)" i "Ret hjørner" dem. Det sker også automatisk, når man trykker "Færdig" efter hjørnegennemgangen.
- **Hvilke billeder hører til samme rum:**
  - billeder på samme etage, hvis kameraposition ligger inde i rummets omrids;
  - eller billeder, hvis eget omrids har midten inde i det (`roomGroup`).
- **Sådan virker det** (`P360.fuseRoom`):
  1. Væggene findes i hvert billede med "Find kanterne".
  2. Hvert ekstra billede bliver placeret præcist (drejning og position) ud fra de vægge, det deler med hovedbilledet. Startpunktet er placeringen fra ringene.
  3. Hver væg bliver et vægtet gennemsnit af alle tydelige observationer. Nære, skarpe billeder vægter mest. Er billederne uenige, bliver usikkerheden større.
  4. Hjørnerne bliver, hvor væggene krydser hinanden.
- **Gemmes:**
  - Hovedbilledet får `scene.fused = { with, seen, err, at }`.
  - De andre får `scene.roomOf` (hovedbilledets id) og `scene.roomRel` (placering i forhold til hovedbilledet, som "Placér alle" bevarer).
  - Alle billeder får samme omrids.
  - Plantegningen tegner rummet én gang med en nål pr. billede, og CSV'en skriver "Samme rum som …" i stedet for at tælle arealet to gange.
- **Testet:**
  - Syntetiske rum: med 2–3 billeder, der deler mindst to vægge, er hjørnerne 1–3,5 cm fra de rigtige. Deler de næsten ingen vægge, er det 5–12 cm, og den viste ± afspejler det.
  - Browsertest: et syntetisk møbleret rum på 4,03 × 3,20 m. Rummet blev målt til 4,01 × 3,21 m ud fra to billeder, med AI-hjørner op til 12 cm ved siden af og billede 2 placeret 35 cm / 6° forkert. Billede 2 endte 1,6 cm fra sin rigtige plads.
- **Afprøvet på de rigtige billeder fra "Test"** (mod Floorfys mål):
  - Badeværelset (2,08 × 1,52 m) blev 2,05 × 1,63–1,70 m. Hvert billede fandt kun én tydelig væg, så billederne kunne ikke samles.
  - Soveværelset: loftkanterne blev fundet, men målene hoppede 10–20 % efter startgættet.
  - Konklusion: på rodede, dunkle billeder i 2576 px når den automatiske del ikke få cm. Hjørnerne skal sættes med luppen, og ét kendt mål skal indtastes.
- **Rettet efter afprøvningen:** vægge, der kun ses ved loftet, bruges ikke længere sammen med gulvvægge, når loftafstanden er gættet. Det kunne før bøje rummet: badeværelsets dybde sprang fra 1,70 til 2,11 m. Er det kun loftkanterne, der ses, beholdes formen, og appen siger, at størrelsen er et skøn.
- **Begrænsning:**
  - Loftkanten forudsætter et fladt loft. I rum med skråt loft (fx stuen i "Test") må man stole på gulvkanterne.
  - Det er ikke afprøvet mod Floorfys mål på de rigtige billeder.

## Plantegningsmodel (trænet på Polygons egne rum)

- **Hvorfor egen model:** de offentlige modeller til 360-billeder (HorizonNet, LGT-Net m.fl.) er trænet på datasæt, der kun må bruges til ikke-kommerciel forskning. Derfor træner vi vores egen med samme opbygning (MIT-kode).
  - Træningssættet ligger i `tools/layout-model/`. Se README dér.
- **Træningsdata:**
  - "Rummet passer" i "Ret hjørner" gemmer `scene.layoutOk`. Det fjernes igen, hvis et hjørne flyttes.
  - `export_polyplan.py` henter de bekræftede rum.
  - Rumhøjden skal være kendt (`scene.roomHeight` eller `tour.roomHeight`).
- **Model i brug:** administratorer uploader `layout.int8.onnx` under Indstillinger → Plantegningsmodel.
  - Filen gemmes i bucket `p360`, og `p360_config.doc.layoutModel = { id, name, size, at }`.
  - Modellen kører i browseren med ONNX Runtime Web 1.20.1, som hentes fra jsDelivr, kun når der er en model.
- **Når der er en model:**
  - "Ringe og plan automatisk" sætter hjørnerne med modellen i stedet for AI's gæt. `outlineBy = 'model'`, rumhøjden måles, og vægliner gemmes i `scene.modelLines`.
  - "Find rummet" gør det samme for ét billede.
  - "Saml billeder" bruger modellens vægge, når de findes.
- **Testet:**
  - Hele kæden i browseren (upload → hent ONNX Runtime → kør → hjørner → bekræft) er testet med en testmodel, der returnerer det rigtige svar for et syntetisk rum på 4,03 × 3,20 m. Resultat: 4,03 × 3,20 m og rumhøjde 2,50 m.
  - Træning, ONNX-eksport og kørsel i ONNX Runtime Web er afprøvet med en minimal træning på CPU. En ResNet18-model kører på ca. 1,5 s pr. billede i én tråd.
- **Status:** der er ingen trænet model endnu. Det kræver bekræftede rum og en GPU. Indtil da bruges AI-hjørnerne og "Find kanterne" som før.

## Flere billeder i samme rum giver ét rum

- **Automatisk:** "Ringe og plan automatisk" grupperer billederne efter rum, når ringe og placering er lavet (`roomClusters`). To billeder er samme rum, når:
  - AI'en har sagt det: `same_room` fra p360-ai's link-svar, gemt som `scene.ai.same[id]`. Har AI'en sagt "forskellige rum", vinder det altid, også over hele grupper.
  - eller hvert kamera står mindst 35 cm inde i det andet billedes rum;
  - eller det ene gør, og AI'en har kaldt begge rum det samme (fx "Stue").
- **Hovedbillede:** det billede, hvis rum er størst.
  - Billederne bliver samlet med "Saml billeder", så vægge set i flere billeder bliver præcise.
  - Kan et billedes vægge ikke matches, kommer det alligevel med i rummet på sin ring-placering. Rummet tegnes aldrig to gange.
- **Rumgennemgang og plan:**
  - "Ret hjørnerne nu?" viser kun ét billede pr. rum.
  - Plantegningen tegner rummet én gang med en nål pr. billede.
  - Rumoversigt og CSV viser én række med indholdet fra alle billederne, samme genstand talt én gang (højeste antal), og "Samlet fra N billeder".
- **p360-ai:** link-prompten spørger nu også om `same_room`. Version 2 er deployet 12-11-2026. Kildekoden ligger i `supabase/staged/functions/p360-ai/`.
- **Forskellige rumtyper:** har AI'en kaldt de to rum noget forskelligt (fx Køkken og Stue), forbliver de to rum, medmindre AI'en har set begge billeder og sagt "samme rum".
- **Testet:**
  - To billeder af ét syntetisk rum plus et køkken. Resultat: 2 rum, 3 nåle, rumgennemgang "1 af 2", og stuens indhold talt én gang.
  - Den eksisterende test med 3 forskellige rum giver stadig 3 rum.

## Ringe til alle steder og trapper

- **Ringe til alle billeder i rummet:** "Ringe og plan automatisk" og "Færdig" efter hjørnegennemgangen laver ringe ud fra plantegningen (`planRings`, `by: 'plan'`). Man er ikke længere låst til billedernes rækkefølge.
  - Der kommer en ring til hvert andet billede i samme rum, på dets stativplads.
  - Der kommer en ring gennem hver dør eller åbning, AI'en har set, til billedet i rummet bag den, når rummene støder op til hinanden (højst 60 cm imellem).
  - Ringene laves om hver gang. Ringe, en person har sat, røres aldrig.
  - Ringene bruges ikke til at placere billederne (`autoPlace` springer `by: 'plan'` over).
- **Trapper:** en forbindelse til et billede på en anden etage vises som et orange trappeskilt "Op til 1. sal" / "Ned til stueetagen" i stedet for en gulvring.
  - Ser AI'en en trappe op (ned), forbindes billedet til et billede på etagen over (under), helst ét med trappe den anden vej, ellers det nærmeste i rækkefølgen.
  - Skiltet sidder ved trappen, AI'en så.
- **Testet:** 3 billeder i én stue plus et loft. Stuen blev ét rum med ringe mellem alle tre billeder, "Op til 1. sal" ved trappen, og klik førte op og "Ned til stueetagen" tilbage.

## Forbind automatisk (uden plantegning)

- **Standard nu:** plantegning ud fra 360-billeder er slået fra. Den kom ikke tæt nok på Floorfys plan for "Test".
  - Knappen hedder "Forbind automatisk".
  - Den laver rumanalyse (navn, etage, indhold, trapper), samler billeder af samme rum, laver ringe og trapper og viser ingen plantegning. `tour.plan.mode = 'none'`.
  - Plantegningen kommer i stedet fra LiDAR eller et uploadet billede (fx Encircle) under Plantegning → Billede.
  - Indstillinger → "Lav plantegning ud fra 360-billederne (eksperimentel)" slår den gamle opførsel til igen (`config.planFrom360`).
- **Gå frit rundt:** ud over billederne i rækkefølge sammenligner AI'en alle par på samme etage (højst 120 par, nærmeste i rækkefølgen først).
  - Der laves ringe, når AI'en siger, at man kan gå direkte derhen: `visible`, dvs. samme rum eller lige gennem en dør eller åbning, eller når det er samme rum.
  - Svarene gemmes i `scene.ai.vis`. Par, der allerede er spurgt om, spørges ikke igen.
- **Placering:** ringen trækkes ind på gulvet i rummet, så den ikke står i en væg. AI'ens rigtige punkt for stativet gemmes i `hotspot.spot` og bruges til at placere billederne. Før blev de presset sammen på 1–2 m.
- **Trapper i hele rummet:** ser blot ét billede i et rum trappen, får alle billeder i rummet skiltet "Op til 1. sal" i trappens retning.
- **Indstillinger:** `planFrom360` og `layoutModel` indlæses nu fra databasen. Før blev ukendte nøgler sprunget over ved genindlæsning.
- **p360-ai version 3** (spørger om `visible`) er deployet 12-11-2026. Kildekoden ligger i `supabase/staged/functions/p360-ai/`.

## Ringe på stativets plads og etager rettet (12-11-2026)

- **Ringenes placering:** ringene sidder nu, hvor AI'en så det andet stativ (`hotspot.spot`), 0,6–7 m væk.
  - Før blev de trukket ind til ca. 0,8 m, fordi AI'ens grove rumhjørner blev brugt som vægge, og så lå ringene oven i hinanden.
  - Kun et omrids, en person har tjekket (eller modellen eller LiDAR har fundet), må stoppe en ring ved væggen (`trustedOutline`).
- **Ringe i samme retning:** ligger flere ringe oven i hinanden (fx flere billeder bag samme dør), beholdes én (`spreadRings`): først samme rum, så synlig, ellers den nærmeste. Ringe, en person har sat, røres aldrig.
- **Ældre sager:** rettes automatisk, når en redaktør åbner sagen.
- **Etager:** et billede, som AI'en satte på en anden etage end alle de billeder, det hænger sammen med, flyttes til deres etage (`smoothLevels`). I "Test" havde AI'en sat ét stuebillede på 1. sal.
- **Samme rum:** gælder kun billeder på samme etage.
- **Afprøvet på data fra "Test":** AI'ens svar om, hvor stativerne stod, modsiger hinanden med op til 140° mellem par. Derfor kan en plantegning ikke bygges ud fra dem.
  - En prøve med billedgenkendelse (SIFT og vandret relativ position mellem billederne) fandt 18 pålidelige billedpar, der dækker alle billeder i stueetagen, med under 2° hældning. Det er grundlaget, hvis vi vil placere billederne præcist.

## Uden plantegning, billedgenkendelse og hurtigere visning (12-11-2026)

- **Plantegning slået helt fra:** plantegningen kommer fra Encircle, når deres API er klar. Konstanten `NO_PLAN = true` i viewer-koden skjuler:
  - minikort og plantegningsknap;
  - "Tegn rum", "Ret hjørner" og "Plantegning" i redigeringen;
  - indstillingerne "Plantegning fra 360-billeder" og "Plantegningsmodel";
  - kvadratmeter i "Rum og indhold".
  - Koden er bevaret, så en Encircle-plan kan vises senere. LiDAR-scannets egen "Plan"-visning (målevisning) er uændret.
- **"Forbind automatisk" med billedgenkendelse:** før AI-parrene sammenlignes billederne direkte:
  - OpenCV (AKAZE, 6000 punkter pr. billede) finder fælles punkter mellem billeder på samme etage, op til 3 billeder fra hinanden i optagerækkefølgen (eller som AI'en så fra hinanden).
  - Kameraerne står vandret, så kun drejning og retning skal findes. Afstanden findes ud fra punkter på gulvet og kamerahøjden.
  - Drejningerne skal gå op rundt i hver løkke (A→B→C = A→C). Par, der ikke gør det, kasseres; svage par beholdes kun, hvis de passer med de stærke.
  - Ringen lægges præcis i retningen af det andet stativ (`vision` på ringen). Hvor billedgenkendelsen ikke finder nok, bruges AI'ens gæt som før.
  - OpenCV hentes fra jsDelivr (`opencv-wasm@4.3.0-10`, ca. 7 MB, caches bagefter) og kører i en baggrundsworker, så siden ikke fryser. Ca. 6 s pr. billede.
  - Afprøvet på billeder fra "Test": ringene mellem to billeder peger modsat hinanden og stemmer med kameraernes drejning.
- **Hurtigere visning:**
  - Når man går til et nyt billede, vises det lille forhåndsbillede med det samme, og det skarpe billede skifter ind, når det er hentet (samme visning, ingen hop).
  - Billederne, man kan gå til fra det billede, man står i, hentes i baggrunden (højst 5 ad gangen, de 8 seneste gemmes). De åbner derfor skarpt med det samme.

## En del af PolyPlan (12-11-2026)

- **Hvor:** menupunktet "3D-scanninger" åbner `/3d-scanninger` (`src/pages/ScansPage.tsx`) inde i PolyPlans layout. Selve 3D-appen (`public/3d/index.html`) kører i en ramme fra samme side med `?embed=1`.
- **Login og roller:** kun PolyPlan. Er man logget ud, sendes hele siden til PolyPlans login og tilbage bagefter (`returnTo=/3d-scanninger`). Uden 3D-rolle vises en kort besked uden links.
- **Adresse:** rammen sender den åbne rundvisning (`#t-…`) til PolyPlan, som skriver den i adressen. Rammen tager kun imod beskeder fra samme side og samme vindue.
- **Genindlæsning:** rammens egen adresse forbliver `/3d/index.html?embed=1`; kun standalone-visning normaliserer til `/3d`. Ellers åbner genindlæsning Reacts legacy-redirect inde i rammen i stedet for 3D-viseren.
- **Gamle adresser:** `/3d` og `/3d/index.html` flytter til `/3d-scanninger`. Undtaget er links til forsikringer (`#l-…`) og links fra e-mails om adgangskode; de bliver på den offentlige side.
- **Udseende:** 3D følger PolyPlans lys/mørk-valg og bruger PolyPlans tokens (farver, radius 10 px, skygger).

## Undermenu og vægmål (16-11-2026)
- PolyPlans 3D-punkt kan foldes sammen med pilen. Rundvisninger, Delt med forsikringer og Arkiv vises for den valgte afdeling; den indre sidebar er skjult i indlejret visning.
- Indstillinger ligger nu i en selvstændig Admin → 3D-scanninger-fane, kun synlig for IT-support (`super_admin`); eksisterende formular vises inline i en separat embedded ramme. 3D-undermenuen indeholder kun Rundvisninger, Delt med forsikringer og Arkiv.
- Mål har Gulv og Væg / lodret. På væg fastlægger første klik ved gulv/sokkel dybden; derefter måles start/slut (afstand/højde) eller polygonhjørner (areal). Klik over horisonten accepteres efter referencen.
- Nye vægmål bruger `surface: wall`; ældre gulv-/højdemål ændres ikke. Aktiv viewer og eksport-bundle anvender samme kerne og regressionstests.
- Resultater er skøn, ikke certificerede mål: afhænger af kamerahøjde, kamera i vater og en væg vinkelret på referencens retning. En forkert reference eller skrå væg kan stadig give betydelige fejl.
- Gulvreference genbruges pr. billede mellem Højde, Afstand og Areal. Rød besked vises når billedet mangler reference; Skift væg nulstiller den aktive reference, ikke tidligere mål. Redigér gemmer `scene.wallReference`; i visningstilstand er referenceændringer lokale for rundvisningens aktuelle visning. Et nyt billede bruger kun sin egen reference, og tilbagevenden henter det pågældende billedes tidligere reference.
- Afdelingsvælgeren i 3D starter på PolyPlans aktive afdeling og ændrer ikke afdeling i resten af PolyPlan. IT-support får alle afdelinger; andre får aktiv afdeling og `shared_duty_departments`-partnere. Eksisterende afdelingsmærker i rundvisningslisten bevares.
- Live læseaudit: `p360_tours`/`p360_scenes` bruger eksisterende staff/editor-politikker uden afdelingsafgrænsning; denne ændring indsnævrer kun de tilbudte valg, indfører ingen RLS-lempelse og hævder ikke serverbaseret afdelingsisolering. Config-write bruger eksisterende p360-admin-politik; Admin-fanens IT-begrænsning er UI-adgang, ikke ny serverregel.
- Browserfixture ved 1641×960 og 390×844: kendt vindue 1,20×1,10 m giver 1,20 m afstand, 1,10 m højde og 1,32 m² areal. Ekstern unmanaged Supabase tillader ikke brugerens autentificerede E2E her; ingen deploy.

## Plantegning igen, rumliste, udskrift og links (18-11-2026)

- **Plantegningen er slået til igen** (`NO_PLAN = false`). Minikort, plantegningsknap, "Tegn rum", "Ret hjørner" og kvadratmeter i "Rum og indhold" vises igen. Afsnittet fra 12-11-2026 om at plantegningen er slået fra gælder ikke længere. **(Overhalet: afsnittet "Plantegning fjernet igen (24-11-2026)" nederst i filen.)**
- **Rumliste ved plantegningen:** hvert rum står med mål (længde × bredde for firkantede rum) og areal. Under listen står etagens samlede areal og, ved flere etager, husets. Et klik på et rum åbner rummet. På telefon står listen under plantegningen.
- **Udskriv eller gem som PDF:** knappen i plantegningens top laver én side pr. etage (A4 på tværs) med plantegning, rumliste, I alt og en note om, at målene skal kontrolleres. Kamerapunkterne udelades. Browserens udskrift gemmer som PDF. Virker også i filer til forsikringen.
- **Vægmål langs væggen:** målene står nu langs væggen inde i rummet, så de ikke rammer nabovæggen. Rum, der er for små på skærmen, viser kun navn og areal; målene står i rumlisten.
- **Minikortet** viser rummet (og etagen, når der er flere) nederst, og skærmlæsere får det samme at vide.
- **Døre, åbninger og vinduer på plantegningen:** AI-analysen af hvert billede gemmer allerede retningen til døre, åbninger og vinduer (`ai.openings`). Plantegningen sætter dem, hvor retningen fra kameraet rammer rummets væg: dør som hul med dørblad og slagbue, åbning som hul, vindue med vinduessymbol. Hullet skærer igennem væggen på begge sider, så en dør mellem to rum ses i begge. Trapper vises ikke på planen. Flere billeder i samme rum giver ikke dobbelte døre (samme type inden for 0,7 m slås sammen).
- **Møbler og hvidevarer:** inventar fra AI-analysen (`ai.items`) i kategorierne møbler og hvidevarer vises som små firkanter med navn, cirka hvor AI'en så dem og altid inden for rummet. "Vis møbler og hvidevarer" ved rumlisten slår dem fra, også i udskriften.
- **Sammenhængende rum:** vægge har nu tykkelse (12 cm). På tegningen flyttes et rum op til 0,7 m (eller 0,4 m tilbage), så en væg over for naboens væg ligger oven i den. Gemte placeringer ændres ikke, og plantegningseditoren viser stadig de rigtige placeringer. En fælles væg får kun sit mål skrevet én gang.
- **Omdøb rum:** redaktører kan omdøbe et rum med blyanten i rumlisten. Rummets navn er billedets navn, så det samme navn står i billedrækken og "Rum og indhold".
- **Link på markeringer:** en markering kan have et valgfrit link. Kun `https://` og `http://` bliver til links; `javascript:`, `data:` og andre adresser vises aldrig som link. Linket åbner i en ny fane (`noopener`) og står også i CSV-eksporten.
- **Lovables ændringer** fra 13.–16. november (vægmål, indlejret visning, værktøjsknapper til markering og sløring) er flettet ind i kilden, før ændringerne blev bygget.
- **Tests:** `test/round1.mjs` (9 tjek) og de eksisterende pakker (plan2, polyplan, lidar, archive, embed) er grønne. Testene, der tidligere krævede, at plantegningen var væk, tjekker nu, at den er der.

## Polygon-brand på delte links (19-11-2026)

- **Velkomstkort:** et delt link åbner med et kort med firmaets logo, "360°-rundvisning fra Polygon A/S", adressen, rundvisningens titel, sagsnr., skadenr., hvem linket er til (forsikringsselskab og skadebehandler fra delingsdialogen), datoen for billederne, antal scener og hvornår linket udløber. "Start rundvisning" (fokus fra start, Enter eller Esc) lukker kortet. Filer til forsikringen (offline) får samme kort uden udløbsdato.
- **Linje i hovedet:** "Leveret af Polygon A/S · Gyldigt til …" under titlen på delte links. Skjult på telefon.
- **Fanetitel:** adressen og firmanavnet, fx "Skovvej 12, 6000 Kolding · Polygon A/S".
- **Logo på stillbilleder:** billeder taget med kamera-knappen får logoet på et hvidt kort i nederste højre hjørne ved siden af den eksisterende billedtekst.
- **Hvem linket er til** gemmes nu i linkets kopi (`to`, `toContact`). Ældre links får det, næste gang rundvisningen gemmes; indtil da vises forsikringsselskabet fra rundvisningen.
- **Rettet tekst:** et link, der ikke virker, siger ikke længere "log ind på Claude", men beder om at kontakte Polygon for et nyt link.
- Kun 3D-appen. Logo, firmanavn og accentfarve kommer fra de eksisterende 3D-indstillinger (`p360_config`). Ingen ændringer i database, p360-link eller Encircle.

## Billeder, video og statistik på links (19-11-2026)
- Kameraknappen åbner en menu: **Skærmbillede**, **Billede i Full HD** (1920 px bredt), **Billede i 4K** (3840 px bredt) og **Video af rundvisningen**. Billederne tages i skærmens format med logoet i hjørnet; fremviseren vender tilbage til sin egen størrelse bagefter.
- Videoen laves i browseren (MP4 i Chrome/Edge/Safari, ellers WebM), 1920 × 1080: et titelkort med logo, adresse og sagsnr., derefter en rolig 360°-drejning i hvert rum i rundvisningens rækkefølge med rummets navn nederst til venstre og logoet nederst til højre. Fanen skal være åben og synlig, mens den optages; "Annullér" stopper uden fil.
- **Statistik på delte links** (kræver backend, se nedenfor): under Del → Link til forsikring står for hvert link "Åbnet N gange · senest … · i alt … · rum", og "Seneste visninger" viser de sidste 10 med tid, varighed, antal rum og skærmtype (computer, tablet, telefon). Der gemmes ikke IP-adresse, browser eller hvem der kiggede. Visninger fra nogen, der er logget ind, tælles ikke.
- Fremviseren på et link sender "stadig her" hvert 20. sekund og når fanen skjules. Serveren hæver kun tiden, aldrig ud over tiden siden linket blev åbnet (højst 4 timer), og antal rum højst til linkets antal rum.
- **Rækkefølge ved udrulning:** 1) kør `supabase/staged/sql/005_p360_link_stats.sql`, 2) deploy `supabase/staged/functions/p360-link`, 3) udgiv `public/3d/index.html`. Siden virker i enhver rækkefølge; uden tabellen tælles der bare ikke. Rollback: `005_p360_link_stats_rollback.sql`.

## Plantegning fjernet igen (24-11-2026)

- **Plantegningen er ude af brugerfladen igen** (`NO_PLAN = true`), fordi den ikke virkede. Minikortet, plantegningsknappen i værktøjslinjen, "Tegn rum", "Ret hjørner" og "Plantegning" i redigeringen vises ikke, og indstillingerne "Plantegning fra 360-billeder" og "Plantegningsmodel" er skjult.
- **Koden bliver liggende**, så en plan fra Encircle kan vises senere. Afsnittene "Automatisk plantegning (AI)", "Plantegning fra LiDAR-scan", "Plantegningsmodel", "Præcise hjørner fra 360-billeder", "Ringe til alle steder og trapper" og "Plantegning igen, rumliste, udskrift og links" beskriver derfor kode, der ikke er i brugerfladen.
- **"Rum og indhold" bliver** i værktøjslinjen og viser fortsat rum, indhold og noter. Kvadratmeter og rummål kommer fra plantegningen og vises ikke, når planen er slået fra.
- **Mål er ikke rørte:** Gulv og Væg / lodret virker som før, inklusive sokkelreferencen der genbruges pr. billede.
- **Aktiv viewer og eksport-bundle er ændret identisk**, så eksporterede rundvisninger får samme fravalg.
- **Kontrol:** samme rundvisning i to kopier. Med flaget fra er "Tegn rum" og "Plantegning" i redigeringen og plantegningsknappen i værktøjslinjen væk; med flaget på er de der. Ingen fejl i konsollen i nogen af kopierne.

## Ny optagelse fra telefonen (20-12-2026)

- **Hvor:** 3D-scanninger → "Ny optagelse" (`/3d-scanninger/optag`, `src/pages/CapturePage.tsx`). Alle med adgang til 3D-scanninger må optage.
- **To tilstande, valgt efter telefonen** (`src/lib/capture/plan.ts`):
  - **AR med dybde** i Chrome på Android (ARCore via WebXR): telefonens placering i meter ca. 30 gange i sekundet, et dybdegitter på 24 × 18 punkter tre gange i sekundet og, hvor browseren giver adgang til kameraet, ét billede i sekundet (højst 900). Filer: `poses.json`, `depth.json`, `depth.bin`, `frames.json`, `frames/*.jpg`.
  - **Video** på iPhone (Safari og Chrome bruger begge Safaris motor, som ikke kan AR): bagkameraet filmes (MP4 eller WebM, 5 Mbit/s) og bevægelsessensorerne logges. Filer: `video.mp4|webm`, `sensors.json`. Efter optagelsen kan man skrive ét kendt mål (fx en dørbredde), som sætter målestokken.
- **Advarsler undervejs** (`src/lib/capture/warnings.ts`): for tæt på væggen (under 0,5 m, kun AR), for hurtigt, drejer på stedet, står stille, for mørkt, og i AR "mistede overblikket". Den vigtigste vises; telefonen vibrerer kort, når en ny advarsel kommer. "Nyt rum" sætter et mærke i optagelsen.
- **Ikke målfast:** valgt plantegning viser "Ikke målfast. Mål og arealer er vejledende og skal kontrolleres på stedet." Behandlingen gemmer altid planen med `source: 'capture'`, `measured: false`, `notToScale: true`, uanset hvad GPU'en sender.
- **Gemmes på telefonen først** (IndexedDB, `src/lib/capture/store.ts`), så en afbrudt upload kan fortsætte, også efter siden er lukket. Uploaden sender dele på 5 MB til den private bucket `p360-captures` under `<optagelsens id>/`, springer dele over, der allerede ligger der, og sender `manifest.json` til sidst. Derefter slettes kopien på telefonen.
- **Indtil backenden er udrullet** viser siden "Upload er ikke slået til endnu", og optagelser kan kun gemmes på telefonen. Optagelsen og advarslerne kan derfor testes på telefonerne allerede nu.
- **Backend (staged, ikke udrullet):**
  1. `supabase/staged/sql/010_p360_captures.sql`: tabellen `p360_captures`, bucket `p360-captures` (privat, dele højst 10 MB) og politikker. Klienten kan kun oprette egne optagelser, skifte egen fra `uploading` til `uploaded` og uploade under egen optagelse. Rollback: `010_p360_captures_rollback.sql`.
  2. `supabase/staged/functions/p360-capture`: `submit` sender en uploadet optagelse til GPU-serveren med signerede links (6 timer) og ét signeret upload-link til 3D-modellen (`p360/captures/<id>/model.glb`); `result` tager imod plan og 3D fra GPU-serveren (kun en model på netop den sti, og kun hvis filen findes) og sletter den rå optagelse, når alt bestilt er lavet; `sweep` sender optagelser, der stadig venter, igen (højst 10 ad gangen), sletter rå data, der er blevet liggende, og opgiver uploads, der ikke er gjort færdige på 7 dage.
  3. Secrets: `GPU_WORKER_URL`, `GPU_WORKER_TOKEN`, `CAPTURE_CALLBACK_SECRET`. Uden `GPU_WORKER_URL` venter optagelser som "Venter på behandling".
- **GPU:** Lovable Cloud har ingen GPU-beregning, så behandlingen kører på Polygons egen GPU-server hos en europæisk udbyder (anbefalet Elastx i Stockholm; ellers evroc, UpCloud eller Scaleway). Koden ligger i `services/gpu-worker` og er beskrevet i `docs/operations/gpu-worker.md`. Første trin er altid sløring af ansigter, nummerplader, personer og skærme; serveren afviser job, hvor sløring ikke er første trin.
- **Plantegning fra optagelsen** vises under "Dine optagelser" med "Vis plantegning", når behandlingen er færdig: rum med "ca."-arealer, vægge, døre og banneret "Ikke målfast" (`src/components/Capture/CapturePlanView.tsx`).
- **Ikke lavet endnu:** visning af planer og 3D-modeller fra optagelser inde i 3D-appens rundvisninger (plantegningen er stadig slået fra med `NO_PLAN = true`).
