
import { supabase } from '../lib/supabase.js';

export async function sendForm(formData, requestType) {
  if (requestType !== 'contact' && requestType !== 'internship') {
    throw new Error('Неизвестный тип обращения.');
  }

  const values = Object.fromEntries(formData.entries());

  const payload = {
    requestType,

    firstName: String(values.firstName || '').trim(),
    lastName: String(values.lastName || '').trim(),
    email: String(values.email || '').trim(),
    phone: String(values.phone || '').trim(),
    topic: String(values.topic || '').trim(),
    position: String(values.position || '').trim(),
    message: String(values.message || '').trim(),

    consent: Boolean(values.consent),
    _honey: String(values._honey || ''),
    sourcePage: window.location.href,
  };

  const { data, error } = await supabase.functions.invoke(
    'create-request',
    {
      body: payload,
    }
  );

  if (error) {
    let message = error.message || 'Не удалось отправить обращение.';

    if (error.context && typeof error.context.clone === 'function') {
      try {
        const responseData = await error.context.clone().json();
        message = responseData.error || responseData.message || message;
      } catch {
        // Используем исходное сообщение ошибки.
      }
    }

    throw new Error(message);
  }

  if (!data || data.success !== true) {
    throw new Error(
      data?.error || 'Сервис не подтвердил приём обращения.'
    );
  }

  return data;
}
