-- =====================================================================
-- STAGED — REVIEW ONLY. NOT EXECUTED. NOT A MIGRATION FILE.
-- Optagelser til plantegning og 3D fra telefonens browser (PolyPlan → 3D-scanninger → Ny optagelse).
--
-- Regler (besluttet af Kasper 20. dec 2026):
--   * Alle med adgang til 3D-scanninger (p360_is_staff) må optage.
--   * Den rå optagelse gemmes, til både 3D og plantegning er lavet (eller den ene, hvis kun
--     den ene er bestilt). Derefter slettes den af edge function p360-capture.
--   * Personer og andet personhenførbart sløres i behandlingen, før noget gemmes eller vises.
--   * Plantegninger fra en optagelse er ikke målfaste (source 'capture', measured false).
--
-- Klienten må kun:
--   * oprette sin egen optagelse (created_by = auth.uid(), status 'uploading' som standard);
--   * skifte sin egen optagelse fra 'uploading' til 'uploaded';
--   * uploade dele under <optagelsens id>/ i bucket p360-captures, mens den er 'uploading';
--   * se sine egne optagelser (redaktører ser alle).
-- Alt andet (behandling, resultat, sletning) sker med service-nøglen i p360-capture.
--
-- Kør manuelt i Supabase SQL editor efter backup, EFTER 002_polygon_360.sql. Hele filen er én
-- transaktion. Ikke-destruktiv. Rollback: 010_p360_captures_rollback.sql
-- =====================================================================
BEGIN;

-- 1) Tabel -------------------------------------------------------------
CREATE TABLE public.p360_captures (
  id uuid PRIMARY KEY,
  created_by uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users (id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  tour_id text REFERENCES public.p360_tours (id) ON DELETE SET NULL,
  address text CHECK (address IS NULL OR char_length(address) <= 200),
  dept text CHECK (dept IS NULL OR char_length(dept) <= 64),
  mode text NOT NULL CHECK (mode IN ('ar', 'video')),
  purpose text NOT NULL CHECK (purpose IN ('both', 'plan', 'model')),
  status text NOT NULL DEFAULT 'uploading' CHECK (status IN ('uploading', 'uploaded', 'processing', 'done', 'failed')),
  bytes bigint NOT NULL DEFAULT 0 CHECK (bytes BETWEEN 0 AND 5368709120),
  duration_ms integer CHECK (duration_ms IS NULL OR duration_ms BETWEEN 0 AND 3600000),
  plan_done boolean NOT NULL DEFAULT false,
  model_done boolean NOT NULL DEFAULT false,
  result jsonb NOT NULL DEFAULT '{}'::jsonb,
  error text CHECK (error IS NULL OR char_length(error) <= 300),
  job_id text CHECK (job_id IS NULL OR char_length(job_id) <= 200),
  raw_deleted_at timestamptz
);
CREATE INDEX p360_captures_by_creator ON public.p360_captures (created_by, created_at DESC);
CREATE INDEX p360_captures_open ON public.p360_captures (status, created_at) WHERE status IN ('uploading', 'uploaded', 'processing');

CREATE OR REPLACE FUNCTION public.p360_captures_touch() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END $$;
CREATE TRIGGER p360_captures_touch BEFORE UPDATE ON public.p360_captures
  FOR EACH ROW EXECUTE FUNCTION public.p360_captures_touch();

-- 2) Rettigheder: klienten kan kun skrive de kolonner, den har brug for ---
ALTER TABLE public.p360_captures ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.p360_captures FROM anon, authenticated;
GRANT SELECT ON public.p360_captures TO authenticated;
GRANT INSERT (id, tour_id, address, dept, mode, purpose, bytes, duration_ms) ON public.p360_captures TO authenticated;
GRANT UPDATE (status) ON public.p360_captures TO authenticated;

CREATE POLICY "p360 capture insert own" ON public.p360_captures FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.p360_is_staff()) AND created_by = auth.uid());
CREATE POLICY "p360 capture read own or editor" ON public.p360_captures FOR SELECT TO authenticated
  USING (created_by = auth.uid() OR (SELECT public.p360_can_edit()));
CREATE POLICY "p360 capture mark uploaded" ON public.p360_captures FOR UPDATE TO authenticated
  USING (created_by = auth.uid() AND status = 'uploading' AND (SELECT public.p360_is_staff()))
  WITH CHECK (created_by = auth.uid() AND status IN ('uploading', 'uploaded'));

-- 3) Lager: privat bucket, dele på højst 10 MB (klienten sender 5 MB) ---
INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES ('p360-captures', 'p360-captures', false, 10485760)
ON CONFLICT (id) DO UPDATE SET public = false, file_size_limit = 10485760;

CREATE POLICY "p360 capture upload own" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'p360-captures'
    AND EXISTS (SELECT 1 FROM public.p360_captures c
                WHERE c.id::text = (storage.foldername(name))[1] AND c.created_by = auth.uid() AND c.status = 'uploading')
  );
-- Manifestet sendes til sidst og må erstattes, hvis uploaden prøves igen.
CREATE POLICY "p360 capture replace own manifest" ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'p360-captures' AND storage.filename(name) = 'manifest.json'
    AND EXISTS (SELECT 1 FROM public.p360_captures c
                WHERE c.id::text = (storage.foldername(name))[1] AND c.created_by = auth.uid() AND c.status = 'uploading')
  );
-- Listen bruges til at fortsætte en afbrudt upload.
CREATE POLICY "p360 capture list own" ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'p360-captures'
    AND EXISTS (SELECT 1 FROM public.p360_captures c
                WHERE c.id::text = (storage.foldername(name))[1] AND c.created_by = auth.uid())
  );
-- Ingen DELETE-politik: kun p360-capture (service-nøglen) sletter rå optagelser.

COMMIT;
