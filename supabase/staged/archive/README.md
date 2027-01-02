# Arkiv: forældede staged ændringer

Filerne her må **ikke** udrulles. De er gemt som historik.

Pakken "Backend-sikkerhed, Punkt 1" fra 13-11-2026 består af `sql/001_backend_security.sql` og de staged udgaver af `admin-create-user`, `admin-user-role`, `swap-duties`, `vacation-cleanup-assignments` og `send-push/PATCH.md`. Den blev aldrig udrullet. Lovable og senere PR'er har lukket de samme huller direkte i de live funktioner under `supabase/functions/` og i migrationerne, fx IT Support-rollen, nulstilling af adgangskode og læseadgang til personlige rettigheder. En udrulning nu ville overskrive nyere kode.

Arkiveret 02-01-2027 efter gennemgangen (fund 20). Status for alle staged filer står i `docs/operations/staged-status.md`.
