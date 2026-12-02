-- =====================================================================
-- STAGED — REVIEW ONLY. NOT EXECUTED. NOT A MIGRATION FILE.
-- Medarbejderlån: lån og udlån af medarbejdere mellem afdelinger og
-- underafdelinger, med tidsfrist og forlængelse som ved vikarer.
--
-- Regler (besluttet af Kasper 1. dec 2026):
--   * Kun administratorer og IT Support (super_admin) kan låne/udlåne.
--   * Anmodning om at låne godkendes af en admin i den AFGIVENDE enhed.
--   * Udlån (tilbud) accepteres af en admin i den MODTAGENDE enhed.
--   * IT Support opretter lån direkte uden godkendelse.
--   * Admins på begge sider kan forlænge (og afslutte) direkte.
--   * Medarbejderen vises i begge enheder i lånets periode: lånet giver en
--     ekstra user_access-række (loan_id sat), som fjernes, når lånet slutter.
--   * Administratorer og IT Support kan ikke lånes ud (en lånt admin ville
--     få admin-rettigheder i den anden afdeling).
--
-- Kør manuelt i Supabase SQL editor efter backup. Hele filen er én
-- transaktion. Ikke-destruktiv: ingen sletning af eksisterende data.
-- Rollback: 008_employee_loans_rollback.sql
-- =====================================================================
BEGIN;

-- 1) Tabel -------------------------------------------------------------
CREATE TABLE public.employee_loans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id uuid NOT NULL,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  from_department_id uuid NOT NULL REFERENCES public.departments(id) ON DELETE CASCADE,
  from_sub_department_id uuid REFERENCES public.sub_departments(id) ON DELETE CASCADE,
  to_department_id uuid NOT NULL REFERENCES public.departments(id) ON DELETE CASCADE,
  to_sub_department_id uuid REFERENCES public.sub_departments(id) ON DELETE CASCADE,
  direction text NOT NULL CHECK (direction IN ('request', 'offer', 'direct')),
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'active', 'declined', 'cancelled', 'ended')),
  starts_on date NOT NULL,
  ends_on date NOT NULL,
  note text CHECK (note IS NULL OR char_length(note) <= 500),
  requested_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  decided_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  decided_at timestamptz,
  ended_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  ended_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT employee_loans_dates CHECK (ends_on >= starts_on),
  CONSTRAINT employee_loans_not_same_unit CHECK (
    from_department_id <> to_department_id
    OR from_sub_department_id IS DISTINCT FROM to_sub_department_id)
);
CREATE INDEX employee_loans_user_idx ON public.employee_loans (user_id);
CREATE INDEX employee_loans_open_idx ON public.employee_loans (status, starts_on, ends_on)
  WHERE status IN ('pending', 'approved', 'active');
CREATE INDEX employee_loans_from_idx ON public.employee_loans (from_department_id);
CREATE INDEX employee_loans_to_idx ON public.employee_loans (to_department_id);

ALTER TABLE public.employee_loans ENABLE ROW LEVEL SECURITY;
-- Ingen direkte skrivninger: alt går gennem RPC'erne nedenfor.
REVOKE ALL ON public.employee_loans FROM anon, authenticated;
GRANT SELECT ON public.employee_loans TO authenticated;

-- 2) Adgangsrækker fra lån --------------------------------------------
ALTER TABLE public.user_access
  ADD COLUMN loan_id uuid REFERENCES public.employee_loans(id) ON DELETE CASCADE;
CREATE INDEX user_access_loan_id_idx ON public.user_access (loan_id) WHERE loan_id IS NOT NULL;

-- 3) Hjælpefunktioner ---------------------------------------------------
CREATE OR REPLACE FUNCTION public.loan_today()
RETURNS date LANGUAGE sql STABLE SET search_path = ''
AS $$ SELECT (now() AT TIME ZONE 'Europe/Copenhagen')::date $$;

-- Er _uid admin for enheden? IT Support altid. Administrator kræver egen
-- (ikke-lånt) adgang til afdelingen; ved en underafdeling enten adgang til
-- hele afdelingen eller til netop den underafdeling.
CREATE OR REPLACE FUNCTION public.loan_manages_unit(_uid uuid, _dept uuid, _sub uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT _uid IS NOT NULL AND (
    EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _uid AND role = 'super_admin')
    OR (
      EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _uid AND role = 'administrator')
      AND EXISTS (
        SELECT 1 FROM public.user_access ua
         WHERE ua.user_id = _uid AND ua.department_id = _dept AND ua.loan_id IS NULL
           AND (_sub IS NULL OR ua.sub_department_id IS NULL OR ua.sub_department_id = _sub))
    ));
$$;

-- Hører medarbejderen fast (ikke via lån) til enheden?
CREATE OR REPLACE FUNCTION public.loan_is_member(_uid uuid, _dept uuid, _sub uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_access ua
     WHERE ua.user_id = _uid AND ua.department_id = _dept AND ua.loan_id IS NULL
       AND (_sub IS NULL OR ua.sub_department_id = _sub));
$$;

CREATE OR REPLACE FUNCTION public.loan_unit_name(_dept uuid, _sub uuid)
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT d.name || COALESCE(' · ' || s.name, '')
    FROM public.departments d
    LEFT JOIN public.sub_departments s ON s.id = _sub
   WHERE d.id = _dept;
$$;

-- Send en notifikation til alle admins i en enhed (ikke IT Support, ikke _except).
CREATE OR REPLACE FUNCTION public.loan_notify_unit(_dept uuid, _sub uuid, _except uuid, _title text, _message text)
RETURNS void LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path = ''
AS $$
  INSERT INTO public.notifications (user_id, type, title, message, link)
  SELECT DISTINCT ua.user_id, 'loan', _title, _message, '/employees?laan=1'
    FROM public.user_access ua
    JOIN public.user_roles ur ON ur.user_id = ua.user_id AND ur.role = 'administrator'
    JOIN public.profiles p ON p.id = ua.user_id AND COALESCE(p.is_demo, false) = false
   WHERE ua.department_id = _dept AND ua.loan_id IS NULL
     AND (_sub IS NULL OR ua.sub_department_id IS NULL OR ua.sub_department_id = _sub)
     AND ua.user_id IS DISTINCT FROM _except;
$$;

CREATE OR REPLACE FUNCTION public.loan_notify_user(_uid uuid, _title text, _message text)
RETURNS void LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path = ''
AS $$
  INSERT INTO public.notifications (user_id, type, title, message, link)
  SELECT _uid, 'loan', _title, _message, '/employees?laan=1'
   WHERE _uid IS NOT NULL;
$$;

-- Giv adgang til den lånende enhed og markér lånet aktivt.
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
    INSERT INTO public.user_access (user_id, department_id, sub_department_id, loan_id)
    VALUES (l.user_id, l.to_department_id, l.to_sub_department_id, l.id);
  END IF;

  UPDATE public.employee_loans SET status = 'active', updated_at = now() WHERE id = l.id;

  PERFORM public.loan_notify_user(l.user_id, 'Du er udlånt',
    format('Du er udlånt til %s fra %s til og med %s.',
      public.loan_unit_name(l.to_department_id, l.to_sub_department_id),
      to_char(l.starts_on, 'DD.MM.YYYY'), to_char(l.ends_on, 'DD.MM.YYYY')));
END;
$$;

-- Fjern lånets adgang og afslut.
CREATE OR REPLACE FUNCTION public.loan_close(_loan_id uuid, _status text, _by uuid)
RETURNS void LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  DELETE FROM public.user_access WHERE loan_id = _loan_id;
  UPDATE public.employee_loans
     SET status = _status, ended_by = _by, ended_at = now(), updated_at = now()
   WHERE id = _loan_id;
END;
$$;

-- 4) RPC: opret lån -----------------------------------------------------
-- p_kind: 'request' = jeg vil låne (til = min enhed), 'offer' = jeg udlåner
-- (fra = min enhed). IT Support opretter altid direkte.
CREATE OR REPLACE FUNCTION public.create_employee_loans(
  p_kind text,
  p_user_ids uuid[],
  p_from_department_id uuid,
  p_from_sub_department_id uuid,
  p_to_department_id uuid,
  p_to_sub_department_id uuid,
  p_starts_on date,
  p_ends_on date,
  p_note text DEFAULT NULL
)
RETURNS uuid LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_super boolean;
  v_batch uuid := gen_random_uuid();
  v_emp uuid;
  v_loan uuid;
  v_today date := public.loan_today();
  v_name text;
  v_count int;
  v_from text;
  v_to text;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Ikke logget ind' USING ERRCODE = '42501'; END IF;
  IF p_kind NOT IN ('request', 'offer') THEN RAISE EXCEPTION 'Ugyldig type'; END IF;
  v_super := EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = v_uid AND role = 'super_admin');

  IF NOT v_super THEN
    IF p_kind = 'request' AND NOT public.loan_manages_unit(v_uid, p_to_department_id, p_to_sub_department_id) THEN
      RAISE EXCEPTION 'Du kan kun låne til en afdeling, du er administrator for' USING ERRCODE = '42501';
    END IF;
    IF p_kind = 'offer' AND NOT public.loan_manages_unit(v_uid, p_from_department_id, p_from_sub_department_id) THEN
      RAISE EXCEPTION 'Du kan kun udlåne fra en afdeling, du er administrator for' USING ERRCODE = '42501';
    END IF;
  END IF;

  IF p_from_department_id = p_to_department_id
     AND p_from_sub_department_id IS NOT DISTINCT FROM p_to_sub_department_id THEN
    RAISE EXCEPTION 'Fra og til må ikke være samme afdeling';
  END IF;
  IF p_from_sub_department_id IS NOT NULL AND NOT EXISTS (
       SELECT 1 FROM public.sub_departments WHERE id = p_from_sub_department_id AND department_id = p_from_department_id)
  OR p_to_sub_department_id IS NOT NULL AND NOT EXISTS (
       SELECT 1 FROM public.sub_departments WHERE id = p_to_sub_department_id AND department_id = p_to_department_id) THEN
    RAISE EXCEPTION 'Underafdelingen hører ikke til afdelingen';
  END IF;
  IF p_starts_on IS NULL OR p_ends_on IS NULL OR p_ends_on < p_starts_on THEN
    RAISE EXCEPTION 'Slutdato skal være samme dag eller efter startdato';
  END IF;
  IF p_ends_on < v_today THEN RAISE EXCEPTION 'Slutdatoen er overskredet'; END IF;
  IF p_starts_on < v_today THEN p_starts_on := v_today; END IF;
  v_count := COALESCE(array_length(p_user_ids, 1), 0);
  IF v_count = 0 OR v_count > 25 THEN RAISE EXCEPTION 'Vælg mellem 1 og 25 medarbejdere'; END IF;

  FOREACH v_emp IN ARRAY (SELECT array_agg(DISTINCT x) FROM unnest(p_user_ids) x) LOOP
    SELECT name INTO v_name FROM public.profiles WHERE id = v_emp;
    IF NOT public.loan_is_member(v_emp, p_from_department_id, p_from_sub_department_id) THEN
      RAISE EXCEPTION '% hører ikke til den afgivende afdeling', COALESCE(v_name, 'Medarbejderen');
    END IF;
    IF EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = v_emp AND role IN ('administrator', 'super_admin')) THEN
      RAISE EXCEPTION '% er administrator og kan ikke lånes ud', v_name;
    END IF;
    IF public.loan_is_member(v_emp, p_to_department_id, p_to_sub_department_id) THEN
      RAISE EXCEPTION '% hører allerede til den modtagende afdeling', v_name;
    END IF;
    IF EXISTS (
      SELECT 1 FROM public.employee_loans l
       WHERE l.user_id = v_emp AND l.status IN ('pending', 'approved', 'active')
         AND l.to_department_id = p_to_department_id
         AND l.to_sub_department_id IS NOT DISTINCT FROM p_to_sub_department_id
         AND daterange(l.starts_on, l.ends_on, '[]') && daterange(p_starts_on, p_ends_on, '[]')) THEN
      RAISE EXCEPTION '% har allerede et lån til den afdeling i perioden', v_name;
    END IF;

    INSERT INTO public.employee_loans (
      batch_id, user_id, from_department_id, from_sub_department_id,
      to_department_id, to_sub_department_id, direction, status,
      starts_on, ends_on, note, requested_by, decided_by, decided_at)
    VALUES (
      v_batch, v_emp, p_from_department_id, p_from_sub_department_id,
      p_to_department_id, p_to_sub_department_id,
      CASE WHEN v_super THEN 'direct' ELSE p_kind END,
      CASE WHEN v_super THEN 'approved' ELSE 'pending' END,
      p_starts_on, p_ends_on, NULLIF(btrim(p_note), ''), v_uid,
      CASE WHEN v_super THEN v_uid END, CASE WHEN v_super THEN now() END)
    RETURNING id INTO v_loan;

    IF v_super AND p_starts_on <= v_today THEN PERFORM public.loan_activate(v_loan); END IF;
  END LOOP;

  v_from := public.loan_unit_name(p_from_department_id, p_from_sub_department_id);
  v_to := public.loan_unit_name(p_to_department_id, p_to_sub_department_id);
  SELECT count(*) INTO v_count FROM public.employee_loans WHERE batch_id = v_batch;

  IF v_super THEN
    PERFORM public.loan_notify_unit(p_from_department_id, p_from_sub_department_id, v_uid, 'Medarbejdere udlånt',
      format('IT Support har udlånt %s medarbejder(e) til %s.', v_count, v_to));
    PERFORM public.loan_notify_unit(p_to_department_id, p_to_sub_department_id, v_uid, 'Medarbejdere lånt',
      format('IT Support har lånt %s medarbejder(e) fra %s til jer.', v_count, v_from));
  ELSIF p_kind = 'request' THEN
    PERFORM public.loan_notify_unit(p_from_department_id, p_from_sub_department_id, v_uid, 'Anmodning om lån',
      format('%s vil gerne låne %s medarbejder(e) fra %s.', v_to, v_count, v_from));
  ELSE
    PERFORM public.loan_notify_unit(p_to_department_id, p_to_sub_department_id, v_uid, 'Tilbud om udlån',
      format('%s tilbyder at udlåne %s medarbejder(e) til jer.', v_from, v_count));
  END IF;

  RETURN v_batch;
END;
$$;

-- 5) RPC: godkend/afvis -------------------------------------------------
CREATE OR REPLACE FUNCTION public.respond_employee_loans(p_loan_ids uuid[], p_accept boolean)
RETURNS integer LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_today date := public.loan_today();
  l public.employee_loans;
  v_done int := 0;
  v_name text;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Ikke logget ind' USING ERRCODE = '42501'; END IF;

  FOR l IN SELECT * FROM public.employee_loans WHERE id = ANY (p_loan_ids) FOR UPDATE LOOP
    IF l.status <> 'pending' THEN CONTINUE; END IF;
    -- Anmodning besvares af afgiver, tilbud af modtager.
    IF NOT (CASE WHEN l.direction = 'request'
                 THEN public.loan_manages_unit(v_uid, l.from_department_id, l.from_sub_department_id)
                 ELSE public.loan_manages_unit(v_uid, l.to_department_id, l.to_sub_department_id) END) THEN
      RAISE EXCEPTION 'Du kan ikke besvare dette lån' USING ERRCODE = '42501';
    END IF;

    SELECT name INTO v_name FROM public.profiles WHERE id = l.user_id;

    IF p_accept AND l.ends_on < v_today THEN
      UPDATE public.employee_loans SET status = 'cancelled', updated_at = now() WHERE id = l.id;
    ELSIF p_accept THEN
      UPDATE public.employee_loans
         SET status = 'approved', decided_by = v_uid, decided_at = now(), updated_at = now()
       WHERE id = l.id;
      IF l.starts_on <= v_today THEN PERFORM public.loan_activate(l.id); END IF;
      PERFORM public.loan_notify_user(l.requested_by, 'Lån godkendt',
        format('Lånet af %s til %s er godkendt.', v_name, public.loan_unit_name(l.to_department_id, l.to_sub_department_id)));
    ELSE
      UPDATE public.employee_loans
         SET status = 'declined', decided_by = v_uid, decided_at = now(), updated_at = now()
       WHERE id = l.id;
      PERFORM public.loan_notify_user(l.requested_by, 'Lån afvist',
        format('Lånet af %s til %s er afvist.', v_name, public.loan_unit_name(l.to_department_id, l.to_sub_department_id)));
    END IF;
    v_done := v_done + 1;
  END LOOP;
  RETURN v_done;
END;
$$;

-- 6) RPC: forlæng -------------------------------------------------------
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

  IF l.status = 'active' THEN
    PERFORM public.loan_notify_user(l.user_id, 'Lån forlænget',
      format('Dit lån til %s er forlænget til og med %s.',
        public.loan_unit_name(l.to_department_id, l.to_sub_department_id), to_char(p_ends_on, 'DD.MM.YYYY')));
  END IF;
END;
$$;

-- 7) RPC: afslut / annullér ---------------------------------------------
CREATE OR REPLACE FUNCTION public.end_employee_loan(p_loan_id uuid)
RETURNS void LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  l public.employee_loans;
BEGIN
  SELECT * INTO l FROM public.employee_loans WHERE id = p_loan_id FOR UPDATE;
  IF l.id IS NULL OR l.status NOT IN ('pending', 'approved', 'active') THEN
    RAISE EXCEPTION 'Lånet er allerede afsluttet';
  END IF;
  IF NOT (public.loan_manages_unit(v_uid, l.from_department_id, l.from_sub_department_id)
       OR public.loan_manages_unit(v_uid, l.to_department_id, l.to_sub_department_id)) THEN
    RAISE EXCEPTION 'Du kan ikke ændre dette lån' USING ERRCODE = '42501';
  END IF;

  PERFORM public.loan_close(l.id, CASE WHEN l.status = 'active' THEN 'ended' ELSE 'cancelled' END, v_uid);

  IF l.status = 'active' THEN
    PERFORM public.loan_notify_user(l.user_id, 'Lån afsluttet',
      format('Dit lån til %s er afsluttet.', public.loan_unit_name(l.to_department_id, l.to_sub_department_id)));
  END IF;
END;
$$;

-- 8) RPC: lister --------------------------------------------------------
-- Medarbejdere der kan lånes fra en enhed (navn og stilling, ingen kontaktdata).
CREATE OR REPLACE FUNCTION public.list_loanable_employees(p_department_id uuid, p_sub_department_id uuid DEFAULT NULL)
RETURNS TABLE (id uuid, name text, job_title text, sub_department_id uuid, sub_department_name text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role IN ('administrator', 'super_admin')) THEN
    RAISE EXCEPTION 'Kun administratorer' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY
  SELECT DISTINCT ON (p.id) p.id, p.name, p.job_title, ua.sub_department_id, s.name
    FROM public.user_access ua
    JOIN public.profiles p ON p.id = ua.user_id
    LEFT JOIN public.sub_departments s ON s.id = ua.sub_department_id
   WHERE ua.department_id = p_department_id AND ua.loan_id IS NULL
     AND (p_sub_department_id IS NULL OR ua.sub_department_id = p_sub_department_id)
     AND COALESCE(p.is_demo, false) = false
     AND p.status = 'active'
     AND NOT EXISTS (SELECT 1 FROM public.user_roles r
                      WHERE r.user_id = p.id AND r.role IN ('administrator', 'super_admin'))
   ORDER BY p.id, p.name;
END;
$$;

-- Lån som den indloggede kan se: IT Support alle, admins dem hvor de er
-- admin på en af siderne, medarbejderen sine egne.
CREATE OR REPLACE FUNCTION public.list_employee_loans(p_include_closed boolean DEFAULT false)
RETURNS TABLE (
  id uuid, batch_id uuid, user_id uuid, employee_name text,
  from_department_id uuid, from_sub_department_id uuid, from_name text,
  to_department_id uuid, to_sub_department_id uuid, to_name text,
  direction text, status text, starts_on date, ends_on date, note text,
  requested_by uuid, requested_by_name text, decided_by_name text, created_at timestamptz,
  can_respond boolean, can_manage boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  WITH x AS (
    SELECT l.*,
           public.loan_manages_unit(auth.uid(), l.from_department_id, l.from_sub_department_id) AS m_from,
           public.loan_manages_unit(auth.uid(), l.to_department_id, l.to_sub_department_id) AS m_to
      FROM public.employee_loans l
     WHERE p_include_closed OR l.status IN ('pending', 'approved', 'active')
        OR l.updated_at > now() - interval '14 days'
  )
  SELECT x.id, x.batch_id, x.user_id, e.name,
         x.from_department_id, x.from_sub_department_id, public.loan_unit_name(x.from_department_id, x.from_sub_department_id),
         x.to_department_id, x.to_sub_department_id, public.loan_unit_name(x.to_department_id, x.to_sub_department_id),
         x.direction, x.status, x.starts_on, x.ends_on, x.note,
         x.requested_by, rq.name, dc.name, x.created_at,
         x.status = 'pending' AND (CASE WHEN x.direction = 'request' THEN x.m_from ELSE x.m_to END),
         x.status IN ('pending', 'approved', 'active') AND (x.m_from OR x.m_to)
    FROM x
    JOIN public.profiles e ON e.id = x.user_id
    LEFT JOIN public.profiles rq ON rq.id = x.requested_by
    LEFT JOIN public.profiles dc ON dc.id = x.decided_by
   WHERE x.m_from OR x.m_to OR x.user_id = auth.uid()
   ORDER BY (x.status = 'pending') DESC, x.starts_on, e.name;
$$;

-- Afdelinger og underafdelinger, som den indloggede er admin for (til
-- "min side" i dialogen). IT Support får alle.
CREATE OR REPLACE FUNCTION public.list_loan_manageable_units()
RETURNS TABLE (department_id uuid, sub_department_id uuid, name text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT d.id, NULL::uuid, d.name FROM public.departments d
   WHERE public.loan_manages_unit(auth.uid(), d.id, NULL)
     AND (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'super_admin')
          OR EXISTS (SELECT 1 FROM public.user_access ua WHERE ua.user_id = auth.uid()
                      AND ua.department_id = d.id AND ua.sub_department_id IS NULL AND ua.loan_id IS NULL))
  UNION ALL
  SELECT s.department_id, s.id, d.name || ' · ' || s.name
    FROM public.sub_departments s JOIN public.departments d ON d.id = s.department_id
   WHERE public.loan_manages_unit(auth.uid(), s.department_id, s.id)
  ORDER BY 3;
$$;

-- 9) Dagligt job: start fremtidige lån, afslut udløbne ------------------
CREATE OR REPLACE FUNCTION public.process_employee_loans()
RETURNS integer LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_today date := public.loan_today();
  r record;
  v_n int := 0;
BEGIN
  FOR r IN SELECT id FROM public.employee_loans
            WHERE status = 'approved' AND starts_on <= v_today AND ends_on >= v_today LOOP
    PERFORM public.loan_activate(r.id); v_n := v_n + 1;
  END LOOP;
  FOR r IN SELECT id, status FROM public.employee_loans
            WHERE status IN ('pending', 'approved', 'active') AND ends_on < v_today LOOP
    PERFORM public.loan_close(r.id, CASE WHEN r.status = 'active' THEN 'ended' ELSE 'cancelled' END, NULL);
    v_n := v_n + 1;
  END LOOP;
  RETURN v_n;
END;
$$;

-- 10) Rettigheder --------------------------------------------------------
REVOKE ALL ON FUNCTION public.loan_today() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.loan_manages_unit(uuid, uuid, uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.loan_is_member(uuid, uuid, uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.loan_unit_name(uuid, uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.loan_notify_unit(uuid, uuid, uuid, text, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.loan_notify_user(uuid, text, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.loan_activate(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.loan_close(uuid, text, uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.process_employee_loans() FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.create_employee_loans(text, uuid[], uuid, uuid, uuid, uuid, date, date, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.respond_employee_loans(uuid[], boolean) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.extend_employee_loan(uuid, date) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.end_employee_loan(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.list_loanable_employees(uuid, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.list_employee_loans(boolean) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.list_loan_manageable_units() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_employee_loans(text, uuid[], uuid, uuid, uuid, uuid, date, date, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.respond_employee_loans(uuid[], boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.extend_employee_loan(uuid, date) TO authenticated;
GRANT EXECUTE ON FUNCTION public.end_employee_loan(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.list_loanable_employees(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.list_employee_loans(boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.list_loan_manageable_units() TO authenticated;

-- Læsning direkte fra tabellen (fx realtime) følger samme regel som listen.
-- loan_i_manage spørger kun om den indloggede selv.
CREATE OR REPLACE FUNCTION public.loan_i_manage(_dept uuid, _sub uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$ SELECT public.loan_manages_unit(auth.uid(), _dept, _sub) $$;
REVOKE ALL ON FUNCTION public.loan_i_manage(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.loan_i_manage(uuid, uuid) TO authenticated;

CREATE POLICY employee_loans_select ON public.employee_loans FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid())
      OR public.loan_i_manage(from_department_id, from_sub_department_id)
      OR public.loan_i_manage(to_department_id, to_sub_department_id));

-- 11) Cron: hver time (lån starter/slutter ved dansk midnat) -------------
SELECT cron.schedule('employee-loans-process', '5 * * * *', $$SELECT public.process_employee_loans();$$);

COMMIT;
