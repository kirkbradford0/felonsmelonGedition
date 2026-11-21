// Shared runtime world for outreach (single-instance pilot). Both the
// operator routes and the public unsubscribe route must agree about
// suppression + tokens, so the world lives here at module scope.
import { createOutreachWorld, unsubscribeWithToken, type OutreachWorld } from "./fm-outreach";

export const outreachWorld: OutreachWorld = createOutreachWorld({
  realProviderCredentialsPresent: Boolean(
    process.env.OUTREACH_SMTP_HOST && process.env.OUTREACH_SMTP_PASSWORD,
  ),
  postalAddress: process.env.FM_POSTAL_ADDRESS ?? "",
  senderName: process.env.FM_SENDER_NAME ?? "Kirk Bradford",
  senderOrg: process.env.FM_SENDER_ORG ?? "Felon's Melon",
  unsubscribeUrlBase: process.env.FM_UNSUB_BASE ?? "https://felonsmelon.com",
});

export function unsubscribeWithTokenForRuntime(token: string) {
  return unsubscribeWithToken(outreachWorld, token);
}