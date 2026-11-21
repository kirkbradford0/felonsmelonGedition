export function hasSupabaseAuthCallbackParams() {
  if (typeof window === "undefined") {
    return false;
  }

  const params = new URLSearchParams(window.location.search);
  const type = params.get("type");

  return (
    params.has("code") ||
    params.has("token_hash") ||
    type === "signup" ||
    type === "recovery" ||
    type === "invite" ||
    window.location.hash.includes("access_token")
  );
}

export function redirectToAuthCallback() {
  if (typeof window === "undefined") {
    return;
  }

  const next = new URLSearchParams(window.location.search).get("next");
  const target = new URL("/auth/callback", window.location.origin);

  if (next) {
    target.searchParams.set("next", next);
  }

  const params = new URLSearchParams(window.location.search);
  for (const key of ["code", "type", "token_hash"]) {
    const value = params.get(key);
    if (value) {
      target.searchParams.set(key, value);
    }
  }

  const hash = window.location.hash;
  window.location.replace(`${target.toString()}${hash}`);
}