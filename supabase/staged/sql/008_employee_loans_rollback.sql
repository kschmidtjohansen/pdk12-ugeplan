-- =====================================================================
-- STAGED — REVIEW ONLY. Rollback af 008_employee_loans.sql.
-- Fjerner lånte adgangsrækker (ikke fast adgang), lånetabellen og jobbet.
-- =====================================================================
BEGIN;
SELECT cron.unschedule('employee-loans-process');
DROP FUNCTION IF EXISTS public.process_employee_loans();
DROP FUNCTION IF EXISTS public.list_loan_manageable_units();
DROP FUNCTION IF EXISTS public.list_employee_loans(boolean);
DROP FUNCTION IF EXISTS public.list_loanable_employees(uuid, uuid);
DROP FUNCTION IF EXISTS public.end_employee_loan(uuid);
DROP FUNCTION IF EXISTS public.extend_employee_loan(uuid, date);
DROP FUNCTION IF EXISTS public.respond_employee_loans(uuid[], boolean);
DROP FUNCTION IF EXISTS public.create_employee_loans(text, uuid[], uuid, uuid, uuid, uuid, date, date, text);
DROP POLICY IF EXISTS employee_loans_select ON public.employee_loans;
DROP FUNCTION IF EXISTS public.loan_i_manage(uuid, uuid);
DROP FUNCTION IF EXISTS public.loan_close(uuid, text, uuid);
DROP FUNCTION IF EXISTS public.loan_activate(uuid);
DROP FUNCTION IF EXISTS public.loan_notify_user(uuid, text, text);
DROP FUNCTION IF EXISTS public.loan_notify_unit(uuid, uuid, uuid, text, text);
DROP FUNCTION IF EXISTS public.loan_unit_name(uuid, uuid);
DROP FUNCTION IF EXISTS public.loan_is_member(uuid, uuid, uuid);
DROP FUNCTION IF EXISTS public.loan_manages_unit(uuid, uuid, uuid);
DROP FUNCTION IF EXISTS public.loan_today();
DELETE FROM public.user_access WHERE loan_id IS NOT NULL;
DROP INDEX IF EXISTS public.user_access_loan_id_idx;
ALTER TABLE public.user_access DROP COLUMN IF EXISTS loan_until;
ALTER TABLE public.user_access DROP COLUMN IF EXISTS loan_id;
DROP TABLE IF EXISTS public.employee_loans;
COMMIT;
