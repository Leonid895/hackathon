// These values are public identifiers from your EmailJS dashboard.
// The public key is intended for browser use. Never put a Private Key here.
export const emailServiceConfig = {
  serviceId: 'YOUR_SERVICE_ID',
  templateId: 'YOUR_TEMPLATE_ID',
  publicKey: 'YOUR_PUBLIC_KEY',
};

export function isEmailServiceConfigured() {
  return Object.values(emailServiceConfig).every(
    (value) => value && !value.startsWith('YOUR_')
  );
}
