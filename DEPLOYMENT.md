# Felon Melon KB 1.0 Deployment Notes

Felon Melon KB 1.0 is a root-level Next.js app. Vercel should build from the repository root, not from a subdirectory.

## Vercel settings

- Framework Preset: `Next.js`
- Root Directory: repo root
- Build Command: default `next build`
- Install Command: default `npm install`
- Output Directory: leave blank

## Required environment variables

Core app:

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
NEXT_PUBLIC_APP_URL=
```

Billing routes:

```bash
STRIPE_SECRET_KEY=
STRIPE_FM_PLUS_PRICE_ID=
STRIPE_FOUNDING_MELON_PRICE_ID=
STRIPE_EXPORT_PRICE_ID=
STRIPE_PACKET_PRICE_ID=
STRIPE_SPONSOR_PASS_PRICE_ID=
STRIPE_SPONSOR_PRICE_ID=
STRIPE_ORG_PILOT_PRICE_ID=
STRIPE_PRICE_ID=
```

Optional:

```bash
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=
```

## What breaks if values are missing

- Missing `NEXT_PUBLIC_SUPABASE_URL` or `NEXT_PUBLIC_SUPABASE_ANON_KEY`
  - Build should still pass.
  - Signed-in coach flows will fail closed and Supabase-backed auth and verification persistence will become unavailable.

- Missing `NEXT_PUBLIC_APP_URL`
  - Build should still pass.
  - Stripe success and cancel redirects may resolve against request origin instead of the intended production base URL.

- Missing `STRIPE_SECRET_KEY`
  - Build should still pass.
  - `/api/stripe/checkout` will return a configuration error instead of starting checkout.

- Missing price ID variables
  - Build should still pass.
  - Checkout falls back to built-in `price_data` for the supported offer types.

- Missing `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`
  - Not currently a build blocker in this codebase.
  - Keep it available if later client-side Stripe features are added.

## Deployment assumptions

- The host can run `next build` and `next start` or an equivalent Next.js runtime.
- Environment variables are available at build and runtime.
- Supabase owns persisted verification records and future auth and app data when configured.
- localStorage is treated as a client-side fallback cache, not the source of truth.
- No Vercel-specific runtime features are required for core FM logic.
- Stripe webhook handling is still placeholder-level and should be completed before production billing is relied on.
- Node is pinned to `22.x` in `package.json` for predictable Vercel behavior.
