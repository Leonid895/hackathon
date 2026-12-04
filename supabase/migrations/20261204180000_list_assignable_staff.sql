CREATE OR REPLACE FUNCTION public.list_assignable_staff()
RETURNS TABLE (
    user_id uuid,
    display_name text,
    role public.app_role
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT
        p.id,
        p.display_name,
        ur.role
    FROM public.profiles AS p
    JOIN public.user_roles AS ur ON ur.user_id = p.id
    WHERE ur.role IN (
        'admin'::public.app_role,
        'manager'::public.app_role
    )
    AND (
        SELECT private.has_staff_role(
            ARRAY['admin', 'manager']::public.app_role[]
        )
    )
    ORDER BY p.display_name;
$$;

REVOKE ALL ON FUNCTION public.list_assignable_staff()
FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.list_assignable_staff()
TO authenticated;