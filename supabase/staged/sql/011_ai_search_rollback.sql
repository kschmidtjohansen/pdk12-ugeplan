-- =====================================================================
-- STAGED — REVIEW ONLY. Rollback af 011_ai_search.sql.
-- Stop først det planlagte job:  select cron.unschedule('polyplan-ai-index');
-- =====================================================================
BEGIN;
DROP FUNCTION IF EXISTS public.assignments_needing_embedding(integer);
DROP FUNCTION IF EXISTS public.semantic_search_assignments(extensions.vector, uuid, integer);
DROP TABLE IF EXISTS public.assignment_embeddings;
-- Udvidelsen vector lades stå (den skader ikke og kan bruges af andet).
COMMIT;
