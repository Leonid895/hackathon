function getNamedKeySet(environmentName: string): string {
  const raw = Deno.env.get(environmentName);
  if (!raw) return '';

  try {
    const keys = JSON.parse(raw) as Record<string, string>;
    return keys.default || '';
  } catch (error) {
    console.error(`Could not read ${environmentName} as a JSON key map:`, error);
    return '';
  }
}

export function getSupabasePublishableKey(): string {
  return getNamedKeySet('SUPABASE_PUBLISHABLE_KEYS')
    || Deno.env.get('SUPABASE_ANON_KEY')
    || '';
}

export function getSupabaseSecretKey(): string {
  return getNamedKeySet('SUPABASE_SECRET_KEYS')
    || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    || '';
}
