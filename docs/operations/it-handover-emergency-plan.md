# Beredskabsplan og IT-overdragelse: PolyPlan

Formål: Polygon IT skal kunne drive, rette og udgive PolyPlan uden Kasper Schmidt Johansen. Dokumentet indeholder **ingen adgangskoder eller nøgleværdier**, kun hvor de findes, og hvem der skal have adgang.

Senest opdateret: 3. december 2026. Ansvarlig for vedligehold: IT (efter overdragelse).

---

## 1. Systemoversigt

```text
[1] Domæner og DNS        polyplan.dk, www.polyplan.dk, pdk12.dk
        ↓
[2] Lovable               Hosting, preview og udgivelse (Publish)
        ↓
[3] GitHub                Kildekode: kschmidtjohansen/pdk12-ugeplan
        ↓
[4] Supabase              Database, login, regler, Edge Functions, filer
                          Projekt: cyuyrpwtkljfiqwgasmn
        ↓
[5] PolyPlan selv         Super Admin-konti, Admin, Driftscenter, Skærme
```

| Lag | Adresse | Hvad sker der, hvis adgangen mangler |
| --- | --- | --- |
| Domæner | Punktum dk + DNS-udbyder | polyplan.dk kan udløbe eller ikke flyttes |
| Lovable | https://lovable.dev (projekt `36e31d23-3e75-40a2-a667-29e15996f644`) | Ingen rettelser kan udgives |
| GitHub | https://github.com/kschmidtjohansen/pdk12-ugeplan | Kode og historik utilgængelig |
| Supabase | https://supabase.com/dashboard/project/cyuyrpwtkljfiqwgasmn | Ingen database-, nøgle- eller backupkontrol |
| PolyPlan | https://polyplan.dk | Ingen kan oprette brugere eller tildele roller |
| EasySignage | EasySignage-konto | Infoskærme kan ikke ændres |

Udgivet adresse: https://polyplan.lovable.app (samme app som polyplan.dk).

---

## 2. Kritiske enkeltpunkter (skal løses nu)

### 2.1 GitHub-repo under personlig konto
- [ ] Flyt repoet til en Polygon GitHub-organisation, **eller** tilføj mindst to IT-personer som Admin.
- [ ] Efter flytning: tjek i Lovable, at GitHub-forbindelsen stadig er "connected" (https://github.com/settings/installations → Lovable → Configure).

### 2.2 Lovable workspace
- [ ] Inviter mindst to IT-personer som Owner/Admin (Workspace Settings → Members).
- [ ] Sørg for, at abonnementet betales af firmaet, ikke et personligt kort.

### 2.3 Supabase organisation
- [ ] Inviter mindst to IT-personer som Owner (Organization Settings → Members).
- [ ] Bekræft betalingsoplysninger og fakturamodtager er firmaets.
- [ ] Bekræft, at backup er slået til (Database → Backups).

### 2.4 Domæner
- [ ] Registrant for polyplan.dk og pdk12.dk skal være Polygon (CVR), ikke en privatperson.
- [ ] IT skal have login til DNS-udbyderen og kende fornyelsesdatoer.

### 2.5 Konti knyttet til personlig e-mail
- [ ] Gennemgå alle ovenstående tjenester for konti, der kun hænger på `kasper.johansen@polygongroup.com`, og tilføj en fælles IT-adresse som ejer/genoprettelse.

---

## 3. Password manager: boksen "PolyPlan Beredskab"

Opret en delt boks i firmaets password manager med:

- [ ] Lovable-login / workspace-adgang
- [ ] GitHub-adgang (organisation eller collaborator)
- [ ] Supabase-login
- [ ] Domæne- og DNS-login
- [ ] EasySignage-login
- [ ] Login til fælles IT-konto `pdkit-admin@polygongroup.com` i PolyPlan
- [ ] Gendannelseskoder (2FA) for alle ovenstående

---

## 4. Nøgler og hemmeligheder

Værdierne ligger **kun** i Supabase (Edge Functions → Secrets) eller i databasens interne konfiguration. De må aldrig stå i koden, `.env` eller SQL. Se også `docs/security/supabase-noegler.md`.

| Navn | Bruges til | Hvor |
| --- | --- | --- |
| `SUPABASE_SECRET_KEYS` / `SUPABASE_PUBLISHABLE_KEYS` | Edge Functions' adgang til databasen | Sættes automatisk af Supabase |
| Publishable key (`sb_publishable_…`) | Appen i browseren (offentlig, må stå i koden) | `src/integrations/supabase/client.ts` |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | Push-beskeder til telefoner | Edge Functions → Secrets |
| `PUSH_TRIGGER_SECRET` | Database-trigger → `send-push` | Secrets + `app_internal_config` |
| `CRON_SECRET` | Planlagte oprydningsjobs | Edge Functions → Secrets |
| `LOVABLE_API_KEY`, `P360_AI_MODEL` | AI i 3D-scanninger (`p360-ai`) | Edge Functions → Secrets |

Ved mistanke om læk: roter nøglen i Supabase (Settings → API Keys / JWT Keys) og opdater den tilhørende secret. Push-nøgler (VAPID) kræver, at brugerne aktiverer notifikationer igen.

---

## 5. Super Admin-konti i PolyPlan (pr. 3. december 2026)

| Konto | Bemærkning |
| --- | --- |
| pdkit-admin@polygongroup.com | Fælles IT-konto, skal være IT's primære nødadgang |
| kasper.johansen@polygongroup.com | Skal deaktiveres ved fratrædelse |
| michael.rangholm@polygongroup.com | |
| morten.kristensen@polygongroup.com | |
| christopher.fritz@polygongroup.com | |
| kenneth.meistrup@polygongroup.com | |
| hemlata.choudhary@polygongroup.com | |

- [ ] IT bekræfter, at `pdkit-admin@polygongroup.com` kan logge ind på https://polyplan.dk/login.
- [ ] Listen gennemgås hvert kvartal.

Kun en eksisterende Super Admin kan tildele rollen Super Admin.

---

## 6. Runbook for IT

### 6.1 PolyPlan er nede
1. Tjek https://status.supabase.com og https://status.lovable.dev.
2. Tjek, at polyplan.dk peger på Lovable i DNS.
3. Log ind som Super Admin → **Admin → Driftscenter** (push, auto-publicering, realtime).
4. Supabase Dashboard → Logs / Edge Functions for fejl.

### 6.2 Udgive en rettelse
1. Ret i Lovable eller via GitHub (ændringer synkroniseres begge veje).
2. Kontrollér i preview.
3. Klik **Publish** i Lovable. polyplan.dk og PWA-appen opdateres.
4. Databaseændringer ligger i `supabase/migrations/`. Ændringer under `supabase/staged/` udrulles **ikke** automatisk og skal gennemgås manuelt.

### 6.3 Oprette en ny IT-supporter
1. PolyPlan → **Admin → Brugere** → Opret bruger.
2. Vælg rollen IT Support (super_admin).
3. Sæt flueben i **"Uden afdeling"**, så personen får global adgang uden at indgå i afdelingernes lister og statistik.

### 6.4 Medarbejder fratræder (herunder systemansvarlig)
1. Deaktiver brugeren i PolyPlan (Admin → Brugere → status).
2. Fjern personen fra Lovable, GitHub, Supabase, DNS og EasySignage.
3. Roter nøgler, personen har haft adgang til (afsnit 4).
4. Skift adgangskoder i boksen "PolyPlan Beredskab".

---

## 7. Dokumentation i repoet

| Fil | Indhold |
| --- | --- |
| `docs/technical-specs/architecture.md` | Sikkerhed, adgangsregler, Edge Functions |
| `docs/technical-specs/database-schema.md` | Tabeller og triggers |
| `docs/technical-specs/data-models.md` | Datamodeller og funktioner |
| `docs/security/supabase-noegler.md` | Nøgleskift og regler for hemmeligheder |
| `docs/operations/backend-security-rollout.md` | Udestående serverændringer (staged) |
| `docs/operations/push-delivery.md` | Push-beskeder |
| `docs/operations/3d-scanninger.md` | 3D-scanninger |
| `docs/operations/medarbejderlaan.md` | Medarbejderlån |
| `docs/operations/driftscenter.md` | Driftscenter |
| `AGENTS.md` | Arkitekturbeslutninger |
| `CHANGELOG.md` | Ændringshistorik |

---

## 8. Kvittering for overdragelse

| Punkt | Udført af | Dato |
| --- | --- | --- |
| GitHub-adgang givet | | |
| Lovable-adgang givet | | |
| Supabase-adgang givet | | |
| Domæne/DNS overdraget | | |
| Password manager-boks oprettet | | |
| IT-login til PolyPlan testet | | |
