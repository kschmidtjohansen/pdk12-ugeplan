-- =====================================================================
-- STAGED — rollback af 012_performance_demo_guard.sql (tilbage til 02-01-2027).
-- =====================================================================
BEGIN;
ALTER POLICY "broadcast_campaigns_select_admins" ON public.broadcast_campaigns
  USING (is_super_admin(auth.uid()) OR (is_current_user_admin() AND ((department_id IS NULL) OR (department_id = ANY (get_user_department_ids())))));
ALTER POLICY "notification_preferences_delete_own" ON public.notification_preferences
  USING (user_id = auth.uid());
ALTER POLICY "notification_preferences_insert_own" ON public.notification_preferences
  WITH CHECK (user_id = auth.uid());
ALTER POLICY "notification_preferences_select_own" ON public.notification_preferences
  USING (user_id = auth.uid());
ALTER POLICY "notification_preferences_update_own" ON public.notification_preferences
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());
ALTER POLICY "p360 own prefs" ON public.p360_prefs
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());
ALTER POLICY "p360 admin removes staff" ON public.p360_staff
  USING ((SELECT p360_is_admin()) AND (user_id <> auth.uid()));
ALTER POLICY "p360 staff see staff" ON public.p360_staff
  USING ((SELECT p360_is_staff()) OR (user_id = auth.uid()));
ALTER POLICY "push_subscriptions_delete_own" ON public.push_subscriptions
  USING (user_id = auth.uid());
ALTER POLICY "push_subscriptions_insert_own" ON public.push_subscriptions
  WITH CHECK (user_id = auth.uid());
ALTER POLICY "push_subscriptions_select_own" ON public.push_subscriptions
  USING (user_id = auth.uid());
ALTER POLICY "push_subscriptions_update_own" ON public.push_subscriptions
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());
DROP INDEX IF EXISTS public.broadcast_campaigns_department_id_idx;
DROP INDEX IF EXISTS public.employee_loans_decided_by_idx;
DROP INDEX IF EXISTS public.employee_loans_ended_by_idx;
DROP INDEX IF EXISTS public.employee_loans_from_sub_department_id_idx;
DROP INDEX IF EXISTS public.employee_loans_requested_by_idx;
DROP INDEX IF EXISTS public.employee_loans_to_sub_department_id_idx;
DROP INDEX IF EXISTS public.screen_display_links_department_id_idx;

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
