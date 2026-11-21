# COST_AND_ACCOUNT_INVENTORY.md — Operation SPINGO

Date: 2026-10-20. Owner: Hermes. Rule: no paid service is introduced without a cost estimate here and Kirk's approval. **No account credentials, keys, or tokens appear in this file — names only.**

## Accounts and services (evidence-backed)

| Account / service | Role | Evidence this run | Access model | Estimated cost | Approval status |
|---|---|---|---|---|---|
| Cloudflare (felonsmelon.com zone) | DNS / nameservers destiny+everton.ns.cloudflare.com | nslookup NS lookup 2026-10-20 | Account access human-only (MCP read-only path documented in skill `references/domain-dns-email.md`) | Free tier assumed — NOT VERIFIED in dashboard | Existing, no change |
| Vercel | Hosting + CI deploy target | vercel-deploy.yml uses `VERCEL_TOKEN` secret; live site 200 | Token = GitHub Actions secret, human-provisioned | Free/Pro tier: **NOT VERIFIED** (dashboard = human-gated) | Existing |
| Supabase | Auth + Postgres + RLS | 24 migrations, supabase libs, `NEXT_PUBLIC_SUPABASE_URL` env name present (value not read) | Dashboard = human-gated; service-role key server-side only | Free/Pro tier: **NOT VERIFIED** | Existing |
| GitHub (kirkbradford0/…) | Source + Actions CI | origin remote + workflow file | FM GitHub credentials human-only (GCM interactive) | Free tier presumed | Existing |
| Stripe | Payments (letter/billing price ids in DEPLOYMENT.md) | `STRIPE_SECRET_KEY` + price-id env names in DEPLOYMENT.md; LAUNCH_STATUS: **BLOCKED, creds unset** | Human-only; no payment-method changes without explicit approval | Transaction fees only when live; $0 currently | Existing but dormant |
| Print-and-mail provider (Lob or Click2Mail) | Physical mail pipeline | `PRINT_MAIL_PROVIDER/API_KEY/BASE_URL/SIGNING_SECRET` env names; webhook HMAC supports both headers | Key = Vercel env, human-provisioned | Pay-per-letter; **rate not verified** — estimate required before first real batch | Existing code, never sent anything |
| OpenAI / Anthropic (coach & AI features) | Sparky/coach/HyperJobs AI | LAUNCH_STATUS: keys unset (`ANTHROPIC_API_KEY` etc.), features fail closed | Human-only | Usage-based if enabled — currently $0 | Dormant |
| Marketing ESP (email campaign) | "Need a Job or a Narrative?" sends | **DOES NOT EXIST YET** — no SPF/MX/DKIM/DMARC records, mock provider in code | — | Estimate required: candidates (Resend, Postmark, Brevo, Amazon SES) — free tiers typically 100–300/day, then ~$0.001–0.01/email; at Kirk's ~100-user scale most free tiers suffice ≈ **$0/mo to start** | **NOT APPROVED — awaiting Kirk's ESP pick** |

## Secrets inventory (names only, values never read or printed)

- Vercel env (deployed): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_APP_URL`/`SITE_URL`, `VERCEL_URL`, `CRON_SECRET`, `STRIPE_SECRET_KEY` + price IDs, `PRINT_MAIL_*` (4), optional `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`.
- GitHub Actions secret: `VERCEL_TOKEN`.
- Documented-but-unset: `OPENAI_API_KEY`, `OPENAI_COACH_MODEL`, `ANTHROPIC_API_KEY`.
- NOT PRESENT anywhere in FM trees (lane rule): Public/Asclepius broker keys, trading env.

## Cost commitments requiring Kirk's approval (currently ZERO new spend)

1. ESP choice (free tier → $0 at launch scale; paid only if list grows past free caps).
2. Vercel Pro (only if free-tier limits hit — not observed).
3. Supabase Pro (only for PITR/backups beyond free tier — decision tied to backup gate).
4. Print-and-mail per-piece cost — estimate required before any real batch (pay-first pipeline already enforces sale-before-send).

## Account-change freeze (Section 4 / mission rules)

No ownership changes, payment-method edits, security-setting changes, or permission changes performed this audit. Nothing in this file was mutated; all account inspection was left at the human-gate boundary.

## Missing information blocking next actions

- Actual Vercel/Supabase tier and billing status → needs Kirk's dashboard (I cannot verify, will not guess).
- ESP pricing table → blocked on ESP selection.
- Print-mail provider per-piece rate → needs provider account or public rate card fetch (Hermes can fetch once provider named).
