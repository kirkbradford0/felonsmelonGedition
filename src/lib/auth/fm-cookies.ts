import {
  applyAuthUserCookie,
  applyDeploySessionCookies,
} from "../fm-consent";

/** Sync FM deploy cookies only when a verified Supabase session exists. */
export function syncFmCookiesForUser(userId: string | null | undefined) {
  if (userId) {
    applyDeploySessionCookies(userId);
    return;
  }

  applyAuthUserCookie(null);
}