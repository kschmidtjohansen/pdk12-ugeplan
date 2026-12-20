-- =====================================================================
-- STAGED — REVIEW ONLY. NOT EXECUTED. NOT A MIGRATION FILE.
-- Søgning på betydning i opgaver (Ctrl/⌘ + K → "Lignende opgaver").
--
-- Vektorerne laves af PolyPlans GPU-server (services/gpu-worker, intfloat/multilingual-e5-small, MIT,
-- 384 tal) via edge function polyplan-ai. Kun service-nøglen skriver. Brugere kan kun læse vektorer for
-- opgaver, de i forvejen må se (politikken spørger assignments, så dens RLS gælder).
--
-- Kør manuelt i Supabase SQL editor efter backup. Hele filen er én transaktion.
-- Rollback: 011_ai_search_rollback.sql
-- =====================================================================
BEGIN;

CREATE EXTENSION IF NOT EXISTS vector WITH SCHEMA extensions;

CREATE TABLE public.assignment_embeddings (
  assignment_id uuid PRIMARY KEY REFERENCES public.assignments (id) ON DELETE CASCADE,
  department_id uuid,
  content_hash text NOT NULL,
  embedding extensions.vector(384) NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX assignment_embeddings_dept ON public.assignment_embeddings (department_id);
CREATE INDEX assignment_embeddings_hnsw ON public.assignment_embeddings
  USING hnsw (embedding extensions.vector_cosine_ops);

ALTER TABLE public.assignment_embeddings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.assignment_embeddings FROM anon, authenticated;
GRANT SELECT ON public.assignment_embeddings TO authenticated;
CREATE POLICY "embeddings follow task visibility" ON public.assignment_embeddings FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.assignments a WHERE a.id = assignment_id));

-- Søgning som den indloggede bruger (SECURITY INVOKER): kun opgaver, brugeren må se.
CREATE OR REPLACE FUNCTION public.semantic_search_assignments(
  query_embedding extensions.vector(384), dept_id uuid, match_count integer DEFAULT 8
)
RETURNS TABLE (id uuid, title text, location text, case_number text, assignment_date date, similarity double precision)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
AS $$
  SELECT a.id, a.title, a.location, a.case_number, a.assignment_date,
         1 - (e.embedding OPERATOR(extensions.<=>) query_embedding) AS similarity
  FROM public.assignment_embeddings e
  JOIN public.assignments a ON a.id = e.assignment_id
  WHERE e.department_id = dept_id AND a.department_id = dept_id
  ORDER BY e.embedding OPERATOR(extensions.<=>) query_embedding
  LIMIT least(greatest(match_count, 1), 20);
$$;
REVOKE ALL ON FUNCTION public.semantic_search_assignments(extensions.vector, uuid, integer) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.semantic_search_assignments(extensions.vector, uuid, integer) TO authenticated;

-- Hvilke opgaver mangler en (ny) vektor. Kun service-nøglen (polyplan-ai, action "index").
CREATE OR REPLACE FUNCTION public.assignments_needing_embedding(batch integer DEFAULT 50)
RETURNS TABLE (id uuid, department_id uuid, content text, content_hash text)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
AS $$
  WITH src AS (
    SELECT a.id, a.department_id,
           concat_ws(' · ', a.title, a.location, a.zip_code, a.city, a.case_number, a.description) AS content
    FROM public.assignments a
    WHERE coalesce(a.is_demo, false) = false
  )
  SELECT s.id, s.department_id, s.content, md5(s.content)
  FROM src s
  LEFT JOIN public.assignment_embeddings e ON e.assignment_id = s.id
  WHERE e.assignment_id IS NULL OR e.content_hash <> md5(s.content)
  LIMIT least(greatest(batch, 1), 200);
$$;
REVOKE ALL ON FUNCTION public.assignments_needing_embedding(integer) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.assignments_needing_embedding(integer) TO service_role;

COMMIT;

-- ---------------------------------------------------------------------
-- Efter udrulning af polyplan-ai (kør separat): indeksér hvert 10. minut.
-- Hemmeligheden ligger i Supabase Vault (navn 'ai_cron_secret'), ikke i SQL:
--   select vault.create_secret('<samme værdi som AI_CRON_SECRET>', 'ai_cron_secret');
--
-- select cron.schedule('polyplan-ai-index', '*/10 * * * *', $cron$
--   select net.http_post(
--     url := 'https://cyuyrpwtkljfiqwgasmn.supabase.co/functions/v1/polyplan-ai',
--     headers := jsonb_build_object('Content-Type', 'application/json',
--       'x-ai-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'ai_cron_secret')),
--     body := '{"action":"index"}'::jsonb);
-- $cron$);
-- ---------------------------------------------------------------------
