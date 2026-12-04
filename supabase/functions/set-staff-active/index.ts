import { createClient } from 'npm:@supabase/supabase-js@2';

const allowedOrigins = new Set(
  (Deno.env.get('ALLOWED_ORIGINS') || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)
);

function getCorsHeaders(origin: string | null) {
  const headers: Record<string, string> = {
    'Access-Control-Allow-Headers':
      'authorization, apikey, x-client-info, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
  };

  if (origin && allowedOrigins.has(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
  }

  return headers;
}

function jsonResponse(
  body: Record<string, unknown>,
  status: number,
  headers: Record<string, string>
) {
  return Response.json(body, { status, headers });
}

Deno.serve(async (request: Request) => {
  const origin = request.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (origin && !allowedOrigins.has(origin)) {
    return jsonResponse(
      { success: false, error: 'Origin не разрешён.' },
      403,
      corsHeaders
    );
  }

  if (request.method !== 'POST') {
    return jsonResponse(
      { success: false, error: 'Метод не поддерживается.' },
      405,
      corsHeaders
    );
  }

  try {
    const authorization = request.headers.get('Authorization');

    if (!authorization?.startsWith('Bearer ')) {
      return jsonResponse(
        { success: false, error: 'Требуется авторизация.' },
        401,
        corsHeaders
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const publishableKeys = JSON.parse(
      Deno.env.get('SUPABASE_PUBLISHABLE_KEYS') || '{}'
    );
    const secretKeys = JSON.parse(
      Deno.env.get('SUPABASE_SECRET_KEYS') || '{}'
    );

    const publishableKey = publishableKeys.default;
    const secretKey = secretKeys.default;

    if (!supabaseUrl || !publishableKey || !secretKey) {
      throw new Error('Не настроены ключи Supabase.');
    }

    const userClient = createClient(
      supabaseUrl,
      publishableKey,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      }
    );

    const adminClient = createClient(
      supabaseUrl,
      secretKey,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      }
    );

    const { data: actorProfile, error: actorProfileError } = await adminClient
      .from('profiles')
      .select('disabled_at')
      .eq('id', userData.user.id)
      .maybeSingle();

    if (
      actorProfileError ||
      !actorProfile ||
      actorProfile.disabled_at !== null
    ) {
      return jsonResponse(
        { error: 'Доступ отключён.' },
        403,
        cors
      );
    }

    const token = authorization.replace(/^Bearer\s+/i, '');

    const {
      data: { user },
      error: authError,
    } = await userClient.auth.getUser(token);

    if (authError || !user) {
      return jsonResponse(
        { success: false, error: 'Сессия недействительна.' },
        401,
        corsHeaders
      );
    }

    const {
      data: actorRole,
      error: actorRoleError,
    } = await adminClient
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .maybeSingle();

    const {
      data: actorProfile,
      error: actorProfileError,
    } = await adminClient
      .from('profiles')
      .select('disabled_at')
      .eq('id', user.id)
      .maybeSingle();

    if (
      actorRoleError ||
      actorProfileError ||
      actorRole?.role !== 'admin' ||
      !actorProfile ||
      actorProfile.disabled_at !== null
    ) {
      return jsonResponse(
        { success: false, error: 'Доступ запрещён.' },
        403,
        corsHeaders
      );
    }

    const body = await request.json();
    const userId = body?.userId;
    const active = body?.active;

    if (
      typeof userId !== 'string' ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(userId) ||
      typeof active !== 'boolean'
    ) {
      return jsonResponse(
        { success: false, error: 'Некорректные данные.' },
        400,
        corsHeaders
      );
    }

    if (userId === user.id) {
      return jsonResponse(
        {
          success: false,
          error: 'Нельзя изменить доступ к собственному аккаунту.',
        },
        400,
        corsHeaders
      );
    }

    const {
      data: targetRole,
      error: targetRoleError,
    } = await adminClient
      .from('user_roles')
      .select('user_id')
      .eq('user_id', userId)
      .maybeSingle();

    if (targetRoleError || !targetRole) {
      return jsonResponse(
        { success: false, error: 'Сотрудник не найден.' },
        404,
        corsHeaders
      );
    }

    // При восстановлении сначала снимаем блокировку Auth.
    // RLS всё ещё блокирует сотрудника, пока disabled_at не сброшен.
    if (active) {
      const { error: unbanError } =
        await adminClient.auth.admin.updateUserById(
          userId,
          { ban_duration: 'none' }
        );

      if (unbanError) {
        throw unbanError;
      }
    }

    const { error: updateError } = await adminClient.rpc(
      'set_staff_active',
      {
        p_actor: user.id,
        p_target: userId,
        p_active: active,
      }
    );

    if (updateError) {
      // Если восстановление не удалось, возвращаем блокировку Auth.
      if (active) {
        await adminClient.auth.admin.updateUserById(
          userId,
          { ban_duration: '876000h' }
        );
      }

      return jsonResponse(
        {
          success: false,
          error: updateError.message ||
            'Не удалось изменить статус сотрудника.',
        },
        400,
        corsHeaders
      );
    }

    // После деактивации закрываем новые входы и обновления сессии.
    // Даже если Auth вернёт ошибку, RLS уже блокирует доступ к данным.
    let warning: string | undefined;

    if (!active) {
      const { error: banError } =
        await adminClient.auth.admin.updateUserById(
          userId,
          { ban_duration: '876000h' }
        );

      if (banError) {
        console.error('Auth ban failed:', banError);
        warning =
          'Доступ к данным отключён, но блокировка входа Auth не удалась.';
      }
    }

    return jsonResponse(
      {
        success: true,
        active,
        warning,
      },
      200,
      corsHeaders
    );
  } catch (error) {
    console.error('set-staff-active failed:', error);

    return jsonResponse(
      {
        success: false,
        error: error instanceof Error
          ? error.message
          : 'Внутренняя ошибка сервера.',
      },
      500,
      corsHeaders
    );
  }
});