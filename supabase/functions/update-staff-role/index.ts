import { createClient } from 'npm:@supabase/supabase-js@2';
import { getCorsHeaders, isAllowedOrigin } from '../_shared/cors.ts';
import { getSupabasePublishableKey, getSupabaseSecretKey } from '../_shared/supabase-keys.ts';

type RoleUpdatePayload = {
  userId?: unknown;
  role?: unknown;
};

const jsonHeaders = { 'Content-Type': 'application/json; charset=utf-8' };

function jsonResponse(body: Record<string, unknown>, status: number, cors: Record<string, string>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...jsonHeaders, ...cors },
  });
}

Deno.serve(async (request: Request) => {
  const origin = request.headers.get('origin');
  const cors = getCorsHeaders(origin);

  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: cors });
  }

  if (!isAllowedOrigin(origin)) {
    return jsonResponse({ error: 'Origin is not allowed.' }, 403, cors);
  }

  if (request.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed.' }, 405, cors);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const publishableKey = getSupabasePublishableKey();
  const serviceRoleKey = getSupabaseSecretKey();

  if (!supabaseUrl || !publishableKey || !serviceRoleKey) {
    return jsonResponse({ error: 'Сервис управления ролями пока не настроен.' }, 503, cors);
  }

  const authorization = request.headers.get('authorization') || '';
  const token = authorization.replace(/^Bearer\s+/i, '');

  if (!token) {
    return jsonResponse({ error: 'Требуется авторизация.' }, 401, cors);
  }

  try {
    const authClient = createClient(supabaseUrl, publishableKey, {
      auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    });
    const { data: userData, error: userError } = await authClient.auth.getUser(token);

    if (userError || !userData.user) {
      return jsonResponse({ error: 'Сессия недействительна или истекла.' }, 401, cors);
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    });

    const { data: actorRole, error: actorRoleError } = await adminClient
      .from('user_roles')
      .select('role')
      .eq('user_id', userData.user.id)
      .maybeSingle();

    if (actorRoleError || actorRole?.role !== 'admin') {
      return jsonResponse({ error: 'Недостаточно прав. Нужна роль администратора.' }, 403, cors);
    }

    const payload = await request.json() as RoleUpdatePayload;
    const targetUserId = typeof payload.userId === 'string' ? payload.userId : '';
    const role = payload.role;

    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(targetUserId)) {
      return jsonResponse({ error: 'Некорректный идентификатор сотрудника.' }, 400, cors);
    }

    if (role !== 'admin' && role !== 'manager' && role !== 'viewer') {
      return jsonResponse({ error: 'Выбрана неизвестная роль сотрудника.' }, 400, cors);
    }

    const { error: updateError } = await adminClient.rpc('set_staff_role', {
      p_actor_id: userData.user.id,
      p_target_user_id: targetUserId,
      p_role: role,
    });

    if (updateError) {
      const isLastAdmin = updateError.message.includes('At least one administrator must remain');
      return jsonResponse({
        error: isLastAdmin
          ? 'Нельзя убрать последнюю роль администратора.'
          : 'Не удалось изменить роль сотрудника.',
      }, isLastAdmin ? 409 : 400, cors);
    }

    return jsonResponse({ success: true, user_id: targetUserId, role }, 200, cors);
  } catch (error) {
    console.error('update-staff-role failed:', error);
    return jsonResponse({ error: 'Внутренняя ошибка сервиса управления ролями.' }, 500, cors);
  }
});
