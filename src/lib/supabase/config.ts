function cleanEnvValue(value: string | undefined) {
  return (value ?? "").trim().replace(/^['"]|['"]$/g, "");
}

export function getPublicSupabaseConfig() {
  const url = cleanEnvValue(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const anonKey = cleanEnvValue(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

  return { url, anonKey };
}

export function isSupabaseConfigured() {
  const { url, anonKey } = getPublicSupabaseConfig();
  return Boolean(url && anonKey);
}