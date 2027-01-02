-- =====================================================================
-- STAGED — REVIEW ONLY. Køres af Claude efter Kaspers OK (gennemgang januar 2027, fund 21 og 22).
-- Ændrer ikke, hvem der må se eller ændre hvad:
--  1) 12 adgangsregler slår brugeren op én gang pr. forespørgsel i stedet for pr. række
--     (auth.uid() -> (select auth.uid()); Supabase-rådgiveren "auth_rls_initplan").
--  2) Indeks på 7 fremmednøgler uden indeks ("unindexed_foreign_keys").
--  3) reset_demo_data og cleanup_demo_data_ttl må kun kaldes af planlagte job, demobrugeren og IT Support.
-- Rollback: 012_performance_demo_guard_rollback.sql
-- =====================================================================
BEGIN;

-- 1) Adgangsregler
ALTER POLICY "broadcast_campaigns_select_admins" ON public.broadcast_campaigns
  USING (is_super_admin((select auth.uid())) OR (is_current_user_admin() AND ((department_id IS NULL) OR (department_id = ANY (get_user_department_ids())))));
ALTER POLICY "notification_preferences_delete_own" ON public.notification_preferences
  USING (user_id = (select auth.uid()));
ALTER POLICY "notification_preferences_insert_own" ON public.notification_preferences
  WITH CHECK (user_id = (select auth.uid()));
ALTER POLICY "notification_preferences_select_own" ON public.notification_preferences
  USING (user_id = (select auth.uid()));
ALTER POLICY "notification_preferences_update_own" ON public.notification_preferences
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));
ALTER POLICY "p360 own prefs" ON public.p360_prefs
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));
ALTER POLICY "p360 admin removes staff" ON public.p360_staff
  USING ((SELECT p360_is_admin()) AND (user_id <> (select auth.uid())));
ALTER POLICY "p360 staff see staff" ON public.p360_staff
  USING ((SELECT p360_is_staff()) OR (user_id = (select auth.uid())));
ALTER POLICY "push_subscriptions_delete_own" ON public.push_subscriptions
  USING (user_id = (select auth.uid()));
ALTER POLICY "push_subscriptions_insert_own" ON public.push_subscriptions
  WITH CHECK (user_id = (select auth.uid()));
ALTER POLICY "push_subscriptions_select_own" ON public.push_subscriptions
  USING (user_id = (select auth.uid()));
ALTER POLICY "push_subscriptions_update_own" ON public.push_subscriptions
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));

-- 2) Indeks på fremmednøgler
CREATE INDEX IF NOT EXISTS broadcast_campaigns_department_id_idx ON public.broadcast_campaigns (department_id);
CREATE INDEX IF NOT EXISTS employee_loans_decided_by_idx ON public.employee_loans (decided_by);
CREATE INDEX IF NOT EXISTS employee_loans_ended_by_idx ON public.employee_loans (ended_by);
CREATE INDEX IF NOT EXISTS employee_loans_from_sub_department_id_idx ON public.employee_loans (from_sub_department_id);
CREATE INDEX IF NOT EXISTS employee_loans_requested_by_idx ON public.employee_loans (requested_by);
CREATE INDEX IF NOT EXISTS employee_loans_to_sub_department_id_idx ON public.employee_loans (to_sub_department_id);
CREATE INDEX IF NOT EXISTS screen_display_links_department_id_idx ON public.screen_display_links (department_id);

-- 3) Demodata
CREATE OR REPLACE FUNCTION public.reset_demo_data()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  result jsonb := '{}'::jsonb;
  cnt integer;
BEGIN
  -- Kun planlagte job (ingen bruger), demobrugeren og IT Support må rydde demodata.
  IF auth.uid() IS NOT NULL AND NOT (
    auth.uid() = '165cdbc9-6722-4c96-97d2-1a87185c8133'::uuid  -- demobrugeren (demoUserService.DEMO_USER_ID)
    OR EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'super_admin')
  ) THEN
    RAISE EXCEPTION 'Kun demobrugeren og IT Support kan rydde demodata' USING ERRCODE = '42501';
  END IF;

  DELETE FROM public.assignments_employees WHERE is_demo = true;
  GET DIAGNOSTICS cnt = ROW_COUNT;
  result := result || jsonb_build_object('assignments_employees', cnt);

  DELETE FROM public.notifications WHERE is_demo = true;
  GET DIAGNOSTICS cnt = ROW_COUNT;
  result := result || jsonb_build_object('notifications', cnt);

  DELETE FROM public.assignments WHERE is_demo = true;
  GET DIAGNOSTICS cnt = ROW_COUNT;
  result := result || jsonb_build_object('assignments', cnt);

  DELETE FROM public.vacations WHERE is_demo = true;
  GET DIAGNOSTICS cnt = ROW_COUNT;
  result := result || jsonb_build_object('vacations', cnt);

  DELETE FROM public.on_call_duties WHERE is_demo = true;
  GET DIAGNOSTICS cnt = ROW_COUNT;
  result := result || jsonb_build_object('on_call_duties', cnt);

  DELETE FROM public.warehouse_items WHERE is_demo = true;
  GET DIAGNOSTICS cnt = ROW_COUNT;
  result := result || jsonb_build_object('warehouse_items', cnt);

  DELETE FROM public.cars WHERE is_demo = true;
  GET DIAGNOSTICS cnt = ROW_COUNT;
  result := result || jsonb_build_object('cars', cnt);

  RETURN result;
END;
$function$;

CREATE OR REPLACE FUNCTION public.cleanup_demo_data_ttl()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  result jsonb := '{}'::jsonb;
  cnt integer;
  cutoff timestamptz := NOW() - INTERVAL '15 minutes';
BEGIN
  -- Kun planlagte job (ingen bruger), demobrugeren og IT Support må rydde demodata.
  IF auth.uid() IS NOT NULL AND NOT (
    auth.uid() = '165cdbc9-6722-4c96-97d2-1a87185c8133'::uuid  -- demobrugeren (demoUserService.DEMO_USER_ID)
    OR EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'super_admin')
  ) THEN
    RAISE EXCEPTION 'Kun demobrugeren og IT Support kan rydde demodata' USING ERRCODE = '42501';
  END IF;

  DELETE FROM public.assignments_employees WHERE is_demo = true
    AND assignment_id IN (SELECT id FROM public.assignments WHERE is_demo = true AND created_at < cutoff);
  GET DIAGNOSTICS cnt = ROW_COUNT;
  result := result || jsonb_build_object('assignments_employees', cnt);

  DELETE FROM public.notifications WHERE is_demo = true AND created_at < cutoff;
  GET DIAGNOSTICS cnt = ROW_COUNT;
  result := result || jsonb_build_object('notifications', cnt);

  DELETE FROM public.assignments WHERE is_demo = true AND created_at < cutoff;
  GET DIAGNOSTICS cnt = ROW_COUNT;
  result := result || jsonb_build_object('assignments', cnt);

  DELETE FROM public.vacations WHERE is_demo = true AND created_at < cutoff;
  GET DIAGNOSTICS cnt = ROW_COUNT;
  result := result || jsonb_build_object('vacations', cnt);

  DELETE FROM public.on_call_duties WHERE is_demo = true AND created_at < cutoff;
  GET DIAGNOSTICS cnt = ROW_COUNT;
  result := result || jsonb_build_object('on_call_duties', cnt);

  DELETE FROM public.warehouse_items WHERE is_demo = true AND created_at < cutoff;
  GET DIAGNOSTICS cnt = ROW_COUNT;
  result := result || jsonb_build_object('warehouse_items', cnt);

  DELETE FROM public.cars WHERE is_demo = true AND created_at < cutoff;
  GET DIAGNOSTICS cnt = ROW_COUNT;
  result := result || jsonb_build_object('cars', cnt);

  RETURN result;
END;
$function$;

COMMIT;
