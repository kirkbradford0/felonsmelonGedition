# Stripe + Marketing Day Checklist (Felon's Melon)

**Goal:** Live payments that attach to accounts, plus a tools-first landing page people return to.

## Production probe (no secrets)

Open after deploy:

`https://www.felonsmelon.com/api/stripe/status`

You want:

```json
{ "ok": true, "missing": [] }
```

As of pre-deploy check (2026-07-15): **webhook returned 503** — `STRIPE_WEBHOOK_SECRET` was not configured in production. Fix that before ad spend.

## Vercel env vars (required for FM+)

| Variable | Purpose |
|----------|---------|
| `STRIPE_SECRET_KEY` | Server Checkout + webhooks |
| `STRIPE_WEBHOOK_SECRET` | Signature verify on `/api/stripe/webhook` |
| `NEXT_PUBLIC_APP_URL` | `https://www.felonsmelon.com` (or apex you use) |
| `STRIPE_FM_PLUS_PRICE_ID` | Dashboard Price for $19.99/mo (+ trial) |
| `SUPABASE_SERVICE_ROLE_KEY` | Persist `fm_billing_profiles` from webhooks |
| `NEXT_PUBLIC_SUPABASE_URL` | Auth |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Auth |

Optional but recommended:

| Variable | Purpose |
|----------|---------|
| `STRIPE_PACKET_PRICE_ID` / `STRIPE_EXPORT_PRICE_ID` | $29 packet unlock |
| `STRIPE_SPONSOR_PASS_PRICE_ID` | Sponsor pass |
| `STRIPE_ORG_PILOT_PRICE_ID` | Org pilot |
| `STRIPE_REQUIRE_PRICE_IDS=1` | Force Price IDs even in non-production |

## Stripe Dashboard

1. **Webhook endpoint:** `https://www.felonsmelon.com/api/stripe/webhook`
2. **Events:**  
   `checkout.session.completed`  
   `checkout.session.async_payment_succeeded`  
   `invoice.payment_succeeded`  
   `invoice.payment_failed`  
   `customer.subscription.updated`  
   `customer.subscription.deleted`  
   `customer.subscription.trial_will_end`
3. Copy signing secret → `STRIPE_WEBHOOK_SECRET`
4. Customer portal enabled for cancel/update card
5. Test once in **live** with a real $0 trial start (card required, cancel before day 15)

## Hardened behavior (this pass)

- Legacy `/api/checkout` **410 Gone** (no more open $10 sessions)
- `/api/stripe/checkout` requires sign-in for FM+ and export
- Reuses existing `stripe_customer_id` when present
- Idempotency keys on session create
- Blocks double-checkout if already active pro
- Webhook handles payment failed → `past_due`
- Success route validates `cs_` session id + metadata kind
- Upgrade buttons send users to **login** (not only signup) when unauthenticated

## Marketing smoke test (10 minutes)

1. Incognito → landing loads tools + translator  
2. Search box finds "job" / "check-in"  
3. Start free → onboarding  
4. Log in → Pricing → Start trial → Stripe Checkout opens  
5. Complete trial checkout → land on dashboard `success=true`  
6. Stripe Dashboard → webhook deliveries **200**  
7. Supabase `fm_billing_profiles` row: plan pro / trialing  
8. Cancel in portal → subscription deleted / canceled syncs  

## Do not ship ads if

- `/api/stripe/status` shows missing webhook secret  
- Checkout 503s for signed-in users  
- Success sets cookie but webhook never writes billing profile (entitlements will drift)
