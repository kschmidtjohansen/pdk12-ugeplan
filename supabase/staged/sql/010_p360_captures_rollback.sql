-- =====================================================================
-- STAGED — REVIEW ONLY. Rollback af 010_p360_captures.sql.
-- Tøm først bucket p360-captures i Supabase (Storage → p360-captures → vælg alt → slet), da
-- Supabase ikke tillader at slette lagerfiler med SQL. Bucket'en selv kan slettes bagefter i Storage.
-- =====================================================================
BEGIN;
DROP POLICY IF EXISTS "p360 capture upload own" ON storage.objects;
DROP POLICY IF EXISTS "p360 capture replace own manifest" ON storage.objects;
DROP POLICY IF EXISTS "p360 capture list own" ON storage.objects;
DROP TABLE IF EXISTS public.p360_captures;
DROP FUNCTION IF EXISTS public.p360_captures_touch();
COMMIT;
