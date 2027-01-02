# Status for staged serverændringer

Alt under `supabase/staged/` udrulles manuelt efter gennemgang, aldrig automatisk. Tjekket mod databasen og de udrullede edge functions den 02-01-2027.

## SQL

| Fil | Status | Bemærkning |
| --- | --- | --- |
| `001_backend_security.sql` | Arkiveret | Forældet; hullerne er lukket på anden vis. Se `supabase/staged/archive/README.md`. |
| `002_polygon_360.sql` | Kørt | |
| `003_security_hardening.sql` | Kørt | Bl.a. skærmlinks (Admin → Skærme). |
| `004_screen_display_lockdown.sql` | Venter | Køres, når den sidste skærm uden skærmlink (ved Næstved) er skiftet til et link. |
| `005_p360_link_stats.sql` | Kørt | |
| `006_drive_estimates.sql` | Kørt | |
| `007_remove_dead_cron_job.sql` | Kørt | |
| `008_employee_loans.sql` | Kørt | |
| `009_employee_loans_until.sql` | Kørt | |
| `010_p360_captures.sql` | Venter | Kræver GPU-serveren (`docs/operations/gpu-worker.md`). |
| `011_ai_search.sql` | Venter | Kræver GPU-serveren. |
| `012_performance_demo_guard.sql` | Venter | Hurtigere adgangsregler, indeks på fremmednøgler, demodata kun for demobrugeren og IT Support. |

## Edge functions

| Funktion | Status | Bemærkning |
| --- | --- | --- |
| `p360-link` | Udrullet | Den udrullede kode er den samme som den staged. |
| `p360-ai` | Venter | Den staged udgave tilføjer "samme rum" og "synlig" til automatiske gulvringe. |
| `p360-capture` | Venter | Kræver `010` og GPU-serveren. |
| `polyplan-ai` | Venter | Kræver `011` og GPU-serveren. |
| `_shared/policies.ts` | Kopi | Skal være byte-identisk med `src/security/backend/policies.ts` (test). |

Opdatér tabellen, hver gang en staged fil køres eller udrulles.
