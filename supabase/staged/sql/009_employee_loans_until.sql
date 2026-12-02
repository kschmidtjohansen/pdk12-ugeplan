-- =====================================================================
-- STAGED — REVIEW ONLY. Medarbejderlån: slutdato på lånets adgangsrække.
--
-- Fejl (2. dec 2026): lånte medarbejdere vises i planlæggeren i uger efter
-- lånet, fordi user_access-rækken ikke bærer lånets periode. Rækken får nu
-- loan_until (= lånets ends_on), som klienten bruger som en vikars
-- udløbsdato. Holdes opdateret ved forlængelse.
-- Rollback: ALTER TABLE public.user_access DROP COLUMN loan_until; og kør
-- loan_activate/extend_employee_loan fra 008 igen.
-- =====================================================================
BEGIN;

ALTER TABLE public.user_access ADD COLUMN loan_until date;

UPDATE public.user_access ua
   SET loan_until = l.ends_on
  FROM public.employee_loans l
 WHERE ua.loan_id = l.id;

CREATE OR REPLACE FUNCTION public.loan_activate(_loan_id uuid)
RETURNS void LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE l public.employee_loans;
BEGIN
  SELECT * INTO l FROM public.employee_loans WHERE id = _loan_id FOR UPDATE;
  IF l.id IS NULL OR l.status <> 'approved' THEN RETURN; END IF;

  -- Har medarbejderen allerede præcis den adgang, oprettes ingen lånerække,
  -- så eksisterende fast adgang aldrig fjernes, når lånet slutter.
  IF NOT EXISTS (
    SELECT 1 FROM public.user_access ua
     WHERE ua.user_id = l.user_id AND ua.department_id = l.to_department_id
       AND ua.sub_department_id IS NOT DISTINCT FROM l.to_sub_department_id)
  THEN
    INSERT INTO public.user_access (user_id, department_id, sub_department_id, loan_id, loan_until)
    VALUES (l.user_id, l.to_department_id, l.to_sub_department_id, l.id, l.ends_on);
  END IF;

  UPDATE public.employee_loans SET status = 'active', updated_at = now() WHERE id = l.id;

  PERFORM public.loan_notify_user(l.user_id, 'Du er udlånt',
    format('Du er udlånt til %s fra %s til og med %s.',
      public.loan_unit_name(l.to_department_id, l.to_sub_department_id),
      to_char(l.starts_on, 'DD.MM.YYYY'), to_char(l.ends_on, 'DD.MM.YYYY')));
END;
$$;

CREATE OR REPLACE FUNCTION public.extend_employee_loan(p_loan_id uuid, p_ends_on date)
RETURNS void LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  l public.employee_loans;
BEGIN
  SELECT * INTO l FROM public.employee_loans WHERE id = p_loan_id FOR UPDATE;
  IF l.id IS NULL OR l.status NOT IN ('pending', 'approved', 'active') THEN
    RAISE EXCEPTION 'Lånet kan ikke forlænges';
  END IF;
  IF NOT (public.loan_manages_unit(v_uid, l.from_department_id, l.from_sub_department_id)
       OR public.loan_manages_unit(v_uid, l.to_department_id, l.to_sub_department_id)) THEN
    RAISE EXCEPTION 'Du kan ikke ændre dette lån' USING ERRCODE = '42501';
  END IF;
  IF p_ends_on IS NULL OR p_ends_on <= l.ends_on THEN
    RAISE EXCEPTION 'Den nye slutdato skal ligge efter den nuværende';
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.employee_loans o
     WHERE o.id <> l.id AND o.user_id = l.user_id AND o.status IN ('pending', 'approved', 'active')
       AND o.to_department_id = l.to_department_id
       AND o.to_sub_department_id IS NOT DISTINCT FROM l.to_sub_department_id
       AND daterange(o.starts_on, o.ends_on, '[]') && daterange(l.starts_on, p_ends_on, '[]')) THEN
    RAISE EXCEPTION 'Forlængelsen overlapper et andet lån';
  END IF;

  UPDATE public.employee_loans SET ends_on = p_ends_on, updated_at = now() WHERE id = l.id;
  UPDATE public.user_access SET loan_until = p_ends_on WHERE loan_id = l.id;

  IF l.status = 'active' THEN
    PERFORM public.loan_notify_user(l.user_id, 'Lån forlænget',
      format('Dit lån til %s er forlænget til og med %s.',
        public.loan_unit_name(l.to_department_id, l.to_sub_department_id), to_char(p_ends_on, 'DD.MM.YYYY')));
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.loan_activate(uuid) FROM PUBLIC, anon, authenticated;

COMMIT;
