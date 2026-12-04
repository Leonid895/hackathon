ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS disabled_at timestamptz;


-- Проверяет, не уволен ли текущий пользователь.
CREATE OR REPLACE FUNCTION private.is_active_staff()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = (SELECT auth.uid())
      AND p.disabled_at IS NULL
  );
$$;

GRANT USAGE ON SCHEMA private TO authenticated;
GRANT EXECUTE ON FUNCTION private.is_active_staff() TO authenticated;


-- Не разрешаем менять disabled_at напрямую из браузера.
CREATE OR REPLACE FUNCTION private.protect_profile_disabled_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF NEW.disabled_at IS DISTINCT FROM OLD.disabled_at
     AND COALESCE(
       current_setting('request.jwt.claim.role', true),
       ''
     ) <> 'service_role'
     AND current_user NOT IN ('postgres', 'supabase_admin') THEN
    RAISE EXCEPTION 'Изменять статус сотрудника можно только серверной функцией';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS protect_profile_disabled_at
ON public.profiles;

CREATE TRIGGER protect_profile_disabled_at
BEFORE UPDATE OF disabled_at ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION private.protect_profile_disabled_at();


-- Дополнительная ограничительная RLS-политика.
-- Она блокирует доступ даже по ранее выданному JWT.
DO $$
DECLARE
  table_name text;
BEGIN
  FOREACH table_name IN ARRAY ARRAY[
    'profiles',
    'user_roles',
    'requests',
    'request_notes',
    'request_activity',
    'request_rate_limits'
  ]
  LOOP
    EXECUTE format(
      'ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',
      table_name
    );

    EXECUTE format(
      'DROP POLICY IF EXISTS active_staff_required ON public.%I',
      table_name
    );

    EXECUTE format(
      'CREATE POLICY active_staff_required
       ON public.%I
       AS RESTRICTIVE
       FOR ALL
       TO authenticated
       USING (private.is_active_staff())
       WITH CHECK (private.is_active_staff())',
      table_name
    );
  END LOOP;
END;
$$;


-- Атомарное изменение статуса сотрудника.
-- Проверка последнего администратора выполняется под advisory lock.
CREATE OR REPLACE FUNCTION public.set_staff_active(
  p_actor uuid,
  p_target uuid,
  p_active boolean
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  target_role public.app_role;
  active_admin_count bigint;
BEGIN
  PERFORM pg_advisory_xact_lock(20261205, 1);

  IF NOT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.profiles p ON p.id = ur.user_id
    WHERE ur.user_id = p_actor
      AND ur.role = 'admin'
      AND p.disabled_at IS NULL
  ) THEN
    RAISE EXCEPTION 'Недостаточно прав';
  END IF;

  IF p_actor = p_target THEN
    RAISE EXCEPTION 'Нельзя изменить доступ к собственному аккаунту';
  END IF;

  SELECT ur.role
  INTO target_role
  FROM public.user_roles ur
  WHERE ur.user_id = p_target;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Сотрудник не найден';
  END IF;

  IF NOT p_active AND target_role = 'admin' THEN
    SELECT count(*)
    INTO active_admin_count
    FROM public.user_roles ur
    JOIN public.profiles p ON p.id = ur.user_id
    WHERE ur.role = 'admin'
      AND p.disabled_at IS NULL;

    IF active_admin_count <= 1 THEN
      RAISE EXCEPTION 'Нельзя уволить последнего активного администратора';
    END IF;
  END IF;

  UPDATE public.profiles
  SET disabled_at = CASE
    WHEN p_active THEN NULL
    ELSE now()
  END
  WHERE id = p_target;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Профиль сотрудника не найден';
  END IF;

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.set_staff_active(uuid, uuid, boolean)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.set_staff_active(uuid, uuid, boolean)
TO service_role;


-- Список сотрудников, которым разрешено назначать заявки.
CREATE OR REPLACE FUNCTION public.list_active_assignable_staff()
RETURNS TABLE (
  user_id uuid,
  role public.app_role,
  display_name text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT
    ur.user_id,
    ur.role,
    p.display_name
  FROM public.user_roles ur
  JOIN public.profiles p ON p.id = ur.user_id
  WHERE private.is_active_staff()
    AND p.disabled_at IS NULL
    AND ur.role IN ('admin', 'manager')
  ORDER BY p.display_name;
$$;

GRANT EXECUTE ON FUNCTION public.list_active_assignable_staff()
TO authenticated;