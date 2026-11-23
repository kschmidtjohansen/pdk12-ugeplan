# Skift til Supabases nye nøgler

Denne vejledning hører til PR'en "Supabase: nye nøgler, login på adresseopslag og oprydning". Følg trinene i rækkefølge. Hvert trin kan rulles tilbage, undtagen 4c (tilbagekaldelse af den gamle hemmelighed).

## Hvorfor

- Supabase lukker de gamle `anon`- og `service_role`-nøgler ved udgangen af 2026. Appen skal være skiftet inden da.
- I repoet lå en hårdkodet service_role-nøgle i en gammel migration. Undersøgelsen 23. nov. 2026 viste, at den ikke er underskrevet med projektets hemmelighed og derfor er ugyldig. Logs for de sidste 7 dage viser heller ingen brug af den. Skiftet fjerner alligevel enhver tvivl.
- De nye nøgler kan skiftes én ad gangen uden nedetid, og hemmelige nøgler afvises, hvis de bruges fra en browser.

## Oversigt

| Trin | Hvem | Hvor | Kan rulles tilbage |
| --- | --- | --- | --- |
| 1. Nye nøgler findes | Kasper | Supabase → Settings → API Keys | Ja |
| 2. Merge PR'en og tjek | Kasper og Claude | GitHub, polyplan.dk, Supabase | Ja (revert) |
| 3. Slå de gamle nøgler fra | Kasper | Supabase → Settings → API Keys | Ja (genaktiver) |
| 4. Nye signeringsnøgler | Kasper | Supabase → Settings → JWT Keys | 4a–4b ja, 4c nej |
| 5. Gør repoet privat | Kasper | GitHub → Settings | Ja |

Vent mindst et døgn mellem trin 2 og 3 og mellem 4b og 4c.

## Trin 1: Nye nøgler

1. Åbn https://supabase.com/dashboard/project/cyuyrpwtkljfiqwgasmn/settings/api-keys.
2. Vælg fanen **Publishable and secret API keys**.
3. Under **Publishable key** skal der stå en nøgle med navnet `default`, der begynder med `sb_publishable_34JZ5w`. Den findes allerede, og PR'en bruger netop den.
4. Under **Secret keys** skal der stå en nøgle med navnet `default`, der begynder med `sb_secret_`.
   - Findes den ikke, klik **Create new API keys** (eller **Add new secret key**) og kald den `default`.
   - Kopiér den ikke nogen steder hen. Edge functions får den automatisk.
5. Åbn https://supabase.com/dashboard/project/cyuyrpwtkljfiqwgasmn/functions/secrets og tjek, at listen viser `SUPABASE_SECRET_KEYS` og `SUPABASE_PUBLISHABLE_KEYS`. De sættes af Supabase selv, og værdierne vises ikke.

Intet ændrer sig for brugerne i dette trin. De gamle nøgler virker stadig.

## Trin 2: Merge PR'en og tjek

PR'en gør følgende:

- Appen og 3D-appen bruger publishable-nøglen i stedet for anon-nøglen.
- Alle edge functions læser den nye hemmelige nøgle (`SUPABASE_SECRET_KEYS`) og bruger kun den gamle som reserve.
- Platformens "Verify JWT" er slået fra i `supabase/config.toml`, fordi alle funktioner selv tjekker brugeren. Det er nødvendigt før trin 4.
- `dawa-proxy` (adresseopslag) kræver nu, at man er logget ind.
- Den døde nøgle er fjernet fra den gamle migration, og `supabase/staged/sql/007_remove_dead_cron_job.sql` er lagt klar.

Sådan gør du:

1. Merge PR'en på GitHub. Lovable henter den og udgiver appen og edge functions. Vent ca. 5 minutter.
2. Tjek appen på https://polyplan.dk:
   - Log ud og ind igen.
   - Åbn Ugeplan, Min Dag og Vagt.
   - Lav en ny opgave og skriv en adresse. Forslagene skal komme frem (det er `dawa-proxy`).
   - Åbn 3D-scanninger og en rundvisning.
   - Admin → Brugere skal vise listen (det er `admin-list-users`).
3. Tjek edge functions i https://supabase.com/dashboard/project/cyuyrpwtkljfiqwgasmn/functions:
   - **Last updated** skal være i dag for de funktioner, PR'en ændrer.
   - Åbn hver af disse og se under **Details**, at **Enforce JWT verification** (Verify JWT) er slået **fra**: `admin-create-user`, `check-user-email`, `admin-user-role`, `admin-user-delete`, `admin-user-status`, `swap-duties`, `p360-ai`. Står den stadig til, så slå den fra og gem.
4. Slet de tre gamle funktioner, som ikke findes i koden og ikke bruges: `mint-token`, `create-demo-user` og `generate-calibration-pdf`. Åbn funktionen → **Details** → **Delete function** nederst → bekræft.
5. Skriv til Claude, at PR'en er ude. Claude:
   - tjekker i logs, at kald nu kommer med de nye nøgler,
   - kører `007_remove_dead_cron_job.sql` efter din godkendelse,
   - udgiver `p360-link` (delte rundvisninger) med den nye nøgle. Den ligger i `supabase/staged` og udgives ikke af Lovable.

Hvis noget fejler: Revert PR'en på GitHub. De gamle nøgler virker stadig, så alt er som før.

## Trin 3: Slå de gamle nøgler fra

Vent mindst et døgn efter trin 2, så alle telefoner, pc'er og skærme har hentet den nye app. Bed Claude om at bekræfte i logs, at der ikke længere kommer kald med `anon` eller `service_role`.

1. Genindlæs skærmene (skærmvisningen), så de kører den nye app.
2. Åbn https://supabase.com/dashboard/project/cyuyrpwtkljfiqwgasmn/settings/api-keys.
3. Vælg fanen **Legacy anon, service_role API keys**.
4. Klik **Disable JWT-based API keys** og bekræft.
5. Tjek straks:
   - Log ind på polyplan.dk i et privat vindue.
   - Åbn Ugeplan og 3D-scanninger.
   - Prøv på en telefon.
6. Hvis noget fejler: Klik **Re-enable JWT-based API keys** på samme side. Fortæl Claude, hvad der fejlede.

Fra nu af virker ingen `anon`- eller `service_role`-nøgle som API-nøgle, heller ikke den, der lå i repoet.

## Trin 4: Nye signeringsnøgler

Brugernes login-tokens er stadig underskrevet med den gamle fælles hemmelighed. Trin 4 skifter til en ny nøgle, der kan roteres, og trækker den gamle tilbage. Undersøgelsen viste ikke, at hemmeligheden er lækket, så trinnet er anbefalet, men ikke akut.

Forudsætninger:
- Trin 2 er gennemført, og Verify JWT er slået fra på alle funktioner.
- Intet i koden tjekker tokens med den gamle hemmelighed. Det er kontrolleret.

### 4a: Migrér

1. Åbn https://supabase.com/dashboard/project/cyuyrpwtkljfiqwgasmn/settings/jwt.
2. Vælg fanen **JWT Signing Keys**.
3. Klik **Migrate JWT secret** og bekræft.
4. Bagefter står den gamle hemmelighed som **Current key** (Legacy HS256), og en ny **ECC (P-256)** står som **Standby key**. Intet ændrer sig for brugerne.

### 4b: Rotér

1. Klik **Rotate keys** og bekræft.
2. Nu underskrives nye tokens med ECC-nøglen. Den gamle hemmelighed står som **Previously used** og accepteres stadig, så ingen bliver logget ud.
3. Tjek polyplan.dk: Log ud og ind, og åbn Ugeplan og Admin → Brugere.

### 4c: Tilbagekald den gamle hemmelighed (kan ikke fortrydes)

1. Vent mindst et døgn efter 4b. Alle aktive brugere får i mellemtiden nye tokens.
   - Tokens udløber som standard efter 1 time. Det kan ses under Authentication → Sessions.
   - Den, der ikke har åbnet appen i et døgn, logges blot ud én gang.
2. Find den tidligere nøgle (Legacy HS256) under **Previously used keys**.
3. Klik **⋯** → **Revoke** og bekræft.
4. Tjek polyplan.dk igen som i 4b.

Nu er den gamle hemmelighed død. Ingen token underskrevet med den, ægte eller falsk, virker længere.

## Trin 5: Gør repoet privat

1. Åbn https://github.com/kschmidtjohansen/pdk12-ugeplan/settings.
2. Rul ned til **Danger Zone**.
3. Klik **Change repository visibility** → **Change to private**.
4. Læs advarslerne, klik videre, og skriv `kschmidtjohansen/pdk12-ugeplan` for at bekræfte.
5. Tjek i Lovable, at GitHub-forbindelsen stadig virker:
   - Projektets GitHub-ikon skal vise "connected".
   - Lav en lille ændring, eller se at den næste ændring kommer frem på GitHub.
   - Lovables GitHub-app har adgang til private repoer på din konto.
6. Hvis Lovable mister adgangen: Åbn https://github.com/settings/installations → Lovable → **Configure**, og vælg repoet under **Repository access**.

Det, der allerede er hentet af andre, kan ikke kaldes tilbage. Derfor er trin 3 og 4 det, der lukker hullet. Trin 5 forhindrer det næste uheld.

## Tjekliste til fremtiden

- Hemmelige nøgler (`sb_secret_…`, Stripe, OpenAI, Resend, osv.) må aldrig stå i koden, i `.env` eller i SQL. De lægges som secrets i Supabase (Edge Functions → Secrets) eller i Vault.
- Alt, der begynder med `VITE_`, ender i browseren. Brug det kun til offentlige værdier som Supabase-adressen og publishable-nøglen.
- Søg et nyt build igennem før større udgivelser: `npm run build` og derefter søgning efter `sb_secret_`, `service_role`, `sk_` og `eyJ` i `dist/`.
- Betalte tjenester skal have et fast loft: Supabase-organisationens **Spend cap** og Lovable-workspacets grænse for AI-forbrug.
