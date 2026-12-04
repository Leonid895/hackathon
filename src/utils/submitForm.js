import { contacts } from '../data/siteContent.js';

export async function sendForm(formData, subject) {
  const payload = Object.fromEntries(formData.entries());

  // Allows the recipient to reply directly to the person who submitted the form.
  if (payload.email) {
    payload._replyto = payload.email;
  }

  payload._subject = subject;
  payload._template = 'table';
  payload._url = window.location.href;

  let response;

  try {
    response = await fetch(contacts.formEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error(
      'Не удалось соединиться с FormSubmit. Проверьте интернет, блокировщики запросов и попробуйте ещё раз.'
    );
  }

  const responseText = await response.text();
  let result = null;

  try {
    result = JSON.parse(responseText);
  } catch {
    // Keep a useful error when a proxy or service responds with HTML.
  }

  if (!response.ok) {
    throw new Error(
      result?.message ||
      `Сервис вернул ошибку HTTP ${response.status}. Попробуйте позже.`
    );
  }

  // FormSubmit returns success as the string "true" or "false" in AJAX mode.
  if (result?.success !== true && result?.success !== 'true') {
    throw new Error(
      result?.message ||
      'FormSubmit не принял заявку. Проверьте, подтверждён ли адрес получателя.'
    );
  }

  return result;
}
