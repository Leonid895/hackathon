// These values are public identifiers from your EmailJS dashboard.
// The public key is intended for browser use. Never put a Private Key here.
export const emailServiceConfig = {
  serviceId: 'service_71g7ctx',
  templateId: 'template_8bphrgn',
  publicKey: 'YO3GU4q0Gwc7FyEU6',
};

export function isEmailServiceConfigured() {
  return Object.values(emailServiceConfig).every(
    (value) => value && !value.startsWith('YOUR_')
  );
}
