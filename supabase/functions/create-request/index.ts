import { createClient } from 'npm:@supabase/supabase-js@2';
import { getCorsHeaders, isAllowedOrigin } from '../_shared/cors.ts';
import { getSupabaseSecretKey } from '../_shared/supabase-keys.ts';

type RequestKind = 'contact' | 'internship';

type IncomingRequest = {
  requestType?: unknown;
  firstName?: unknown;
  lastName?: unknown;
  email?: unknown;
  phone?: unknown;
  topic?: unknown;
  position?: unknown;
  message?: unknown;
  consent?: unknown;
  _honey?: unknown;
  sourcePage?: unknown;
};

const jsonHeaders = { 'Content-Type': 'application/json; charset=utf-8' };

function jsonResponse(
  body: Record<string, unknown>,
  status: number,
  cors: Record<string, string>,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...jsonHeaders, ...cors },
  });
}

function cleanText(value: unknown, maxLength: number): string {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : '';
}

function isValidEmail(email: string): boolean {
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

async function sha256(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

function getClientFingerprint(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  const connecting = request.headers.get('cf-connecting-ip')?.trim();
  const realIp = request.headers.get('x-real-ip')?.trim();
  const ip = forwarded || connecting || realIp || 'unknown';
  const userAgent = (request.headers.get('user-agent') || 'unknown').slice(0, 180);
  return `${ip}|${userAgent}`;
}

function getRequestKind(value: unknown): RequestKind | null {
  return value === 'contact' || value === 'internship' ? value : null;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

async function sendEmailNotification(
  requestRow: {
    id: string;
    request_type: RequestKind;
    first_name: string;
    last_name: string;
    email: string;
    phone: string | null;
    topic: string | null;
    position: string | null;
    message: string;
    created_at: string;
    source_page: string | null;
  },
): Promise<'sent' | 'failed' | 'not_configured'> {
  const serviceId = Deno.env.get('EMAILJS_SERVICE_ID');
  const templateId = Deno.env.get('EMAILJS_TEMPLATE_ID');
  const publicKey = Deno.env.get('EMAILJS_PUBLIC_KEY');

  if (!serviceId || !templateId || !publicKey) return 'not_configured';

  const submittedAt = new Intl.DateTimeFormat('ru-RU', {
    dateStyle: 'long',
    timeStyle: 'short',
    timeZone: 'Europe/Moscow',
  }).format(new Date(requestRow.created_at));

  const templateParams = {
    request_type: requestRow.request_type === 'internship'
      ? 'Заявка на стажировку в ППК «ВСК»'
      : 'Обращение с сайта ППК «ВСК»',
    sender_name: escapeHtml([requestRow.first_name, requestRow.last_name].filter(Boolean).join(' ')),
    email: escapeHtml(requestRow.email),
    phone: escapeHtml(requestRow.phone || 'Не указан'),
    topic: escapeHtml(requestRow.topic || 'Не указана'),
    position: escapeHtml(requestRow.position || 'Не указано'),
    message: escapeHtml(requestRow.message || 'Сообщение не добавлено'),
    submitted_at: submittedAt,
    page_url: requestRow.source_page || 'https://leonid895.github.io/hackathon/',
  };

  try {
    const response = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        service_id: serviceId,
        template_id: templateId,
        user_id: publicKey,
        template_params: templateParams,
      }),
    });

    if (!response.ok) {
      console.error('EmailJS notification failed with HTTP status', response.status);
      return 'failed';
    }

    return 'sent';
  } catch (error) {
    console.error('EmailJS notification request failed', error);
    return 'failed';
  }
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
  const serviceRoleKey = getSupabaseSecretKey();

  if (!supabaseUrl || !serviceRoleKey) {
    console.error('Supabase server environment is not configured.');
    return jsonResponse({ error: 'Сервис приёма заявок пока не настроен.' }, 503, cors);
  }

  try {
    const contentLength = Number(request.headers.get('content-length') || 0);
    if (contentLength > 12000) {
      return jsonResponse({ error: 'Слишком большой запрос.' }, 413, cors);
    }

    const rawBody = await request.text();
    if (rawBody.length > 12000) {
      return jsonResponse({ error: 'Слишком большой запрос.' }, 413, cors);
    }

    const payload = JSON.parse(rawBody) as IncomingRequest;

    // Quietly discard bot submissions caught by the existing invisible form field.
    if (cleanText(payload._honey, 200)) {
      return jsonResponse({ success: true, ignored: true }, 201, cors);
    }

    const requestType = getRequestKind(payload.requestType);
    const firstName = cleanText(payload.firstName, 80);
    const lastName = cleanText(payload.lastName, 80);
    const email = cleanText(payload.email, 254).toLowerCase();
    const phone = cleanText(payload.phone, 40) || null;
    const topic = cleanText(payload.topic, 160) || null;
    const position = cleanText(payload.position, 160) || null;
    const message = cleanText(payload.message, 5000);
    const consent = payload.consent === true;
    const sourcePage = requestType === 'internship'
      ? 'https://leonid895.github.io/hackathon/#/internship'
      : 'https://leonid895.github.io/hackathon/#/';

    if (!requestType || !firstName || !lastName || !isValidEmail(email) || !consent) {
      return jsonResponse({ error: 'Проверьте обязательные поля и согласие на обработку данных.' }, 400, cors);
    }

    if (requestType === 'contact' && (!topic || message.length < 5)) {
      return jsonResponse({ error: 'Укажите тему обращения и сообщение.' }, 400, cors);
    }

    if (requestType === 'internship' && !position) {
      return jsonResponse({ error: 'Выберите направление стажировки.' }, 400, cors);
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false,
      },
    });

    // Salt the fingerprint with a server-only key so it cannot be reversed from the DB.
    const fingerprint = await sha256(`${serviceRoleKey}:${getClientFingerprint(request)}`);
    const { data: withinLimit, error: rateLimitError } = await adminClient.rpc(
      'consume_request_rate_limit',
      {
        p_key_hash: fingerprint,
        p_max_requests: 6,
        p_window_seconds: 900,
      },
    );

    if (rateLimitError) {
      console.error('Request rate-limit check failed:', rateLimitError.message);
      return jsonResponse({ error: 'Не удалось принять заявку. Попробуйте позже.' }, 503, cors);
    }

    if (withinLimit !== true) {
      return jsonResponse({ error: 'Слишком много попыток. Попробуйте отправить заявку позже.' }, 429, cors);
    }

    const { data: inserted, error: insertError } = await adminClient
      .from('requests')
      .insert({
        request_type: requestType,
        first_name: firstName,
        last_name: lastName,
        email,
        phone,
        topic,
        position,
        message,
        consent: true,
        consent_at: new Date().toISOString(),
        source_page: sourcePage,
      })
      .select('id, request_type, first_name, last_name, email, phone, topic, position, message, created_at, source_page')
      .single();

    if (insertError || !inserted) {
      console.error('Could not save request:', insertError?.message || 'No row returned');
      return jsonResponse({ error: 'Не удалось сохранить заявку. Попробуйте ещё раз.' }, 500, cors);
    }

    // Saving is the primary operation. A mail-provider failure must not make
    // a visitor submit the same personal data again: the request remains stored.
    const notificationStatus = await sendEmailNotification(inserted);
    const notificationPatch = {
      email_notification_status: notificationStatus,
      email_notification_sent_at: notificationStatus === 'sent' ? new Date().toISOString() : null,
    };

    const { error: notificationUpdateError } = await adminClient
      .from('requests')
      .update(notificationPatch)
      .eq('id', inserted.id);

    if (notificationUpdateError) {
      console.error('Could not update notification status:', notificationUpdateError.message);
    }

    return jsonResponse({
      success: true,
      request_id: inserted.id,
      notification_status: notificationStatus,
    }, 201, cors);
  } catch (error) {
    console.error('create-request failed:', error);
    return jsonResponse({ error: 'Внутренняя ошибка сервиса. Попробуйте позже.' }, 500, cors);
  }
});
