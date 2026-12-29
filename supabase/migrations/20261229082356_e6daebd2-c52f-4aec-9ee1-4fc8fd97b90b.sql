-- 1) Fuel-card codes: separate, role-gated table ---------------------------------
CREATE OR REPLACE FUNCTION public.can_access_fuel_codes()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT auth.uid() IS NOT NULL AND (
    EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'super_admin')
    OR COALESCE(
      (SELECT granted FROM public.user_permissions WHERE user_id = auth.uid() AND permission = 'view_fuel_codes'),
      EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'administrator')
      OR EXISTS (
        SELECT 1 FROM public.user_roles ur
        JOIN public.role_permissions rp ON rp.role = ur.role
        WHERE ur.user_id = auth.uid() AND rp.permission = 'view_fuel_codes'
      ),
      false
    )
  );
$$;
REVOKE ALL ON FUNCTION public.can_access_fuel_codes() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_access_fuel_codes() TO authenticated, service_role;

CREATE TABLE public.car_fuel_cards (
  car_id uuid PRIMARY KEY REFERENCES public.cars(id) ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED,
  fuel_card_code text NOT NULL,
  updated_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.car_fuel_cards TO authenticated;
GRANT ALL ON public.car_fuel_cards TO service_role;

ALTER TABLE public.car_fuel_cards ENABLE ROW LEVEL SECURITY;

CREATE POLICY car_fuel_cards_select ON public.car_fuel_cards
  FOR SELECT TO authenticated
  USING (public.can_access_fuel_codes()
         AND EXISTS (SELECT 1 FROM public.cars c WHERE c.id = car_fuel_cards.car_id));

CREATE POLICY car_fuel_cards_insert ON public.car_fuel_cards
  FOR INSERT TO authenticated
  WITH CHECK (public.can_access_fuel_codes() AND public.is_admin_or_skadeleder()
              AND EXISTS (SELECT 1 FROM public.cars c WHERE c.id = car_fuel_cards.car_id));

CREATE POLICY car_fuel_cards_update ON public.car_fuel_cards
  FOR UPDATE TO authenticated
  USING (public.can_access_fuel_codes() AND public.is_admin_or_skadeleder()
         AND EXISTS (SELECT 1 FROM public.cars c WHERE c.id = car_fuel_cards.car_id))
  WITH CHECK (public.can_access_fuel_codes() AND public.is_admin_or_skadeleder()
              AND EXISTS (SELECT 1 FROM public.cars c WHERE c.id = car_fuel_cards.car_id));

CREATE POLICY car_fuel_cards_delete ON public.car_fuel_cards
  FOR DELETE TO authenticated
  USING (public.can_access_fuel_codes() AND public.is_admin_or_skadeleder()
         AND EXISTS (SELECT 1 FROM public.cars c WHERE c.id = car_fuel_cards.car_id));

CREATE TRIGGER update_car_fuel_cards_updated_at
  BEFORE UPDATE ON public.car_fuel_cards
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Move the existing codes out of the broadly readable cars rows.
INSERT INTO public.car_fuel_cards (car_id, fuel_card_code)
SELECT id, btrim(fuel_card_code)
FROM public.cars
WHERE NULLIF(btrim(fuel_card_code), '') IS NOT NULL
  AND fuel_card_code NOT LIKE '***%';

ALTER TABLE public.cars DISABLE TRIGGER cars_security_log_trigger;
UPDATE public.cars SET fuel_card_code = NULL WHERE fuel_card_code IS NOT NULL;
ALTER TABLE public.cars ENABLE TRIGGER cars_security_log_trigger;

-- The legacy column stays (older app versions still send it) but never stores a code:
-- a non-empty value is moved to the protected table, an empty value is ignored.
CREATE OR REPLACE FUNCTION public.move_car_fuel_code()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NULLIF(btrim(NEW.fuel_card_code), '') IS NOT NULL AND NEW.fuel_card_code NOT LIKE '***%' THEN
    INSERT INTO public.car_fuel_cards (car_id, fuel_card_code, updated_by)
    VALUES (NEW.id, btrim(NEW.fuel_card_code), auth.uid())
    ON CONFLICT (car_id) DO UPDATE
      SET fuel_card_code = EXCLUDED.fuel_card_code, updated_by = EXCLUDED.updated_by;
  END IF;
  NEW.fuel_card_code := NULL;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.move_car_fuel_code() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER cars_move_fuel_code
  BEFORE INSERT OR UPDATE ON public.cars
  FOR EACH ROW EXECUTE FUNCTION public.move_car_fuel_code();

-- 2) Temporary-employee fields are not self-editable -------------------------------
CREATE OR REPLACE FUNCTION public.guard_profile_temporary_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NOT NULL
     AND (NEW.is_temporary IS DISTINCT FROM OLD.is_temporary
          OR NEW.expires_at IS DISTINCT FROM OLD.expires_at)
     AND NOT EXISTS (
       SELECT 1 FROM public.user_roles
       WHERE user_id = auth.uid() AND role IN ('administrator', 'super_admin')
     ) THEN
    NEW.is_temporary := OLD.is_temporary;
    NEW.expires_at := OLD.expires_at;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.guard_profile_temporary_fields() FROM PUBLIC, anon, authenticated;

-- Name sorts before set_temporary_user_expiration_trigger, so it runs first.
CREATE TRIGGER guard_profile_temporary_fields
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_profile_temporary_fields();