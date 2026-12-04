import { contacts } from '../data/siteContent.js';

export async function sendForm(formData, subject) {
  const payload = Object.fromEntries(formData.entries());
  payload._subject = subject;
  payload._template = 'table';
  payload._url = window.location.href;

  const response = await fetch(contacts.formEndpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
  });

  let result = null;

  try {
    result = await response.json();
  } catch {
    // The service should return JSON; treat an unreadable response as failure.
  }

  const succeeded = result?.success === true || result?.success === 'true';

  if (!response.ok || !succeeded) {
    throw new Error(result?.message || 'Не удалось отправить форму.');
  }

  return result;
}
