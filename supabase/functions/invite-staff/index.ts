import { createClient } from 'npm:@supabase/supabase-js@2';
import { getCorsHeaders, isAllowedOrigin } from '../_shared/cors.ts';
import {
  getSupabasePublishableKey,
  getSupabaseSecretKey,
} from '../_shared/supabase-keys.ts';

type InvitePayload = {
  email?: unknown;
  displayName?: unknown;
  role?: unknown;
  deliveryMode?: unknown;
};

const jsonHeaders = {
  'Content-Type': 'application/json; charset=utf-8',
};

function jsonResponse(
  body: Record<string, unknown>,
  status: number,
  cors: Record<string, string>
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...jsonHeaders, ...cors },
  });
}

function cleanText(value: unknown, maxLength: number): string {
  return typeof value === 'string'
    ? value.trim().slice(0, maxLength)
    : '';
}

Deno.serve(async (request: Request) => {
  const origin = request.headers.get('origin');
  const cors = getCorsHeaders(origin);

  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: cors });
  }

  if (!isAllowedOrigin(origin)) {
    return jsonResponse(
      { error: 'Origin is not allowed.' },
      403,
      cors
    );
  }

  if (request.method !== 'POST') {
    return jsonResponse(
      { error: 'Method not allowed.' },
      405,
      cors
    );
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const publishableKey = getSupabasePublishableKey();
  const serviceRoleKey = getSupabaseSecretKey();
  const inviteRedirectUrl = Deno.env.get('INVITE_REDIRECT_URL');

  if (
    !supabaseUrl ||
    !publishableKey ||
    !serviceRoleKey ||
    !inviteRedirectUrl
  ) {
    return jsonResponse(
      { error: 'Сервис приглашений пока не настроен.' },
      503,
      cors
    );
  }

  const authorization =
    request.headers.get('authorization') || '';

  const token = authorization.replace(/^Bearer\s+/i, '');

  if (!token) {
    return jsonResponse(
      { error: 'Требуется авторизация.' },
      401,
      cors
    );
  }

  try {
    const authClient = createClient(
      supabaseUrl,
      publishableKey,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
          detectSessionInUrl: false,
        },
      }
    );

    const {
      data: userData,
      error: userError,
    } = await authClient.auth.getUser(token);

    if (userError || !userData.user) {
      return jsonResponse(
        { error: 'Сессия недействительна или истекла.' },
        401,
        cors
      );
    }

    const adminClient = createClient(
      supabaseUrl,
      serviceRoleKey,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
          detectSessionInUrl: false,
        },
      }
    );

    // Проверяем, что вызывающий администратор не уволен.
    const {
      data: actorProfile,
      error: actorProfileError,
    } = await adminClient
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

    // Проверяем роль администратора.
    const {
      data: actorRole,
      error: actorRoleError,
    } = await adminClient
      .from('user_roles')
      .select('role')
      .eq('user_id', userData.user.id)
      .maybeSingle();

    if (actorRoleError || actorRole?.role !== 'admin') {
      return jsonResponse(
        {
          error: 'Недостаточно прав. Нужна роль администратора.',
        },
        403,
        cors
      );
    }

    const payload = await request.json() as InvitePayload;

    const email = cleanText(payload.email, 254).toLowerCase();
    const displayName = cleanText(payload.displayName, 120);
    const role = payload.role;

    // Если режим не передан, используется обычное приглашение.
    const deliveryMode =
      payload.deliveryMode === 'link' ? 'link' : 'email';

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return jsonResponse(
        {
          error: 'Укажите корректный адрес электронной почты.',
        },
        400,
        cors
      );
    }

    if (
      role !== 'admin' &&
      role !== 'manager' &&
      role !== 'viewer'
    ) {
      return jsonResponse(
        { error: 'Выбрана неизвестная роль сотрудника.' },
        400,
        cors
      );
    }

    const userMetadata = {
      full_name: displayName || email.split('@')[0],
    };

    let invitedUserId: string;
    let inviteLink: string | null = null;

    if (deliveryMode === 'link') {
      // Создаём пользователя и генерируем ссылку.
      // Письмо при этом НЕ отправляется.
      const {
        data: inviteData,
        error: inviteError,
      } = await adminClient.auth.admin.generateLink({
        type: 'invite',
        email,
        options: {
          data: userMetadata,
          redirectTo: inviteRedirectUrl,
        },
      });

      if (
        inviteError ||
        !inviteData.user ||
        !inviteData.properties?.action_link
      ) {
        console.error(
          'Invite link generation failed:',
          inviteError?.message || 'No link returned'
        );

        return jsonResponse(
          {
            error:
              'Не удалось создать ссылку. Возможно, этот email уже зарегистрирован.',
          },
          409,
          cors
        );
      }

      invitedUserId = inviteData.user.id;
      inviteLink = inviteData.properties.action_link;
    } else {
      // Обычное приглашение с отправкой письма.
      const {
        data: inviteData,
        error: inviteError,
      } = await adminClient.auth.admin.inviteUserByEmail(
        email,
        {
          data: userMetadata,
          redirectTo: inviteRedirectUrl,
        }
      );

      if (inviteError || !inviteData.user) {
        console.error(
          'Staff invitation failed:',
          inviteError?.message || 'No user returned'
        );

        return jsonResponse(
          {
            error:
              'Не удалось отправить приглашение. Проверьте адрес и наличие аккаунта.',
          },
          409,
          cors
        );
      }

      invitedUserId = inviteData.user.id;
    }

    // Создаём или обновляем профиль.
    const {
      error: profileError,
    } = await adminClient
      .from('profiles')
      .upsert(
        {
          id: invitedUserId,
          display_name: displayName || email.split('@')[0],
          disabled_at: null,
        },
        { onConflict: 'id' }
      );

    // Назначаем выбранную роль.
    const {
      error: roleError,
    } = await adminClient.rpc('set_staff_role', {
      p_actor_id: userData.user.id,
      p_target_user_id: invitedUserId,
      p_role: role,
    });

    if (profileError || roleError) {
      console.error(
        'Could not finish staff setup:',
        profileError?.message || roleError?.message
      );

      return jsonResponse(
        {
          error:
            'Приглашение создано, но не удалось применить роль. Нужна дополнительная настройка.',
        },
        500,
        cors
      );
    }

    return jsonResponse(
      {
        success: true,
        invited_user_id: invitedUserId,
        role,
        deliveryMode,
        inviteLink,
      },
      201,
      cors
    );
  } catch (error) {
    console.error('invite-staff failed:', error);

    return jsonResponse(
      {
        error: 'Внутренняя ошибка сервиса приглашений.',
      },
      500,
      cors
    );
  }
});