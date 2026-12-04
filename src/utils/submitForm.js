import { contacts } from '../data/siteContent.js';
import { emailServiceConfig, isEmailServiceConfigured } from '../data/emailService.js';

function getTemplateParams(formData, requestType) {
  const values = Object.fromEntries(formData.entries());
  const firstName = String(values.firstName || '').trim();
  const lastName = String(values.lastName || '').trim();

  return {
    request_type: requestType,
    sender_name: [firstName, lastName].filter(Boolean).join(' ') || 'Не указано',
    email: String(values.email || '').trim(),
    phone: String(values.phone || '').trim() || 'Не указан',
    topic: String(values.topic || 'Стажировка и практика').trim(),
    position: String(values.position || 'Не указано').trim(),
    message: String(values.message || '').trim() || 'Сообщение не добавлено',
    submitted_at: new Date().toLocaleString('ru-RU', {
      dateStyle: 'long',
      timeStyle: 'short',
    }),
    page_url: window.location.href,
    consent: values.consent ? 'Согласие дано' : 'Не указано',
  };
}

async function sendWithEmailJs(templateParams) {
  const response = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      service_id: emailServiceConfig.serviceId,
      template_id: emailServiceConfig.templateId,
      user_id: emailServiceConfig.publicKey,
      template_params: templateParams,
    }),
  });

  const message = await response.text();

  if (!response.ok) {
    throw new Error(message || `EmailJS вернул ошибку HTTP ${response.status}.`);
  }

  return message;
}

async function sendWithFormSubmit(formData, requestType) {
  const payload = Object.fromEntries(formData.entries());
  payload._replyto = payload.email;
  payload._subject = requestType;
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

  if (result?.success !== true && result?.success !== 'true') {
    throw new Error(
      result?.message ||
      'FormSubmit не принял заявку. Проверьте, подтверждён ли адрес получателя.'
    );
  }

  return result;
}

export async function sendForm(formData, requestType) {
  const templateParams = getTemplateParams(formData, requestType);

  if (isEmailServiceConfigured()) {
    return sendWithEmailJs(templateParams);
  }

  // Existing FormSubmit delivery remains active until EmailJS is configured.
  return sendWithFormSubmit(formData, requestType);
}
