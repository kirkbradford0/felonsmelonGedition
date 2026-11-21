# Melon

Melon is a root-level Next.js app for Felon's Melon KB / FM workflows, including intake, dashboard routing, support packets, proof capture, and deployment-oriented inference tooling.

## Stack

- Next.js App Router
- React
- TypeScript
- Tailwind CSS
- Supabase for auth and persistence when configured
- Stripe routes for paid plan flows

## Local development

```bash
npm install
npm run dev
```

The app runs from the repository root.

## Build

```bash
npm run build
npm run start
```

## Vercel deployment

Use these settings:

- Framework Preset: `Next.js`
- Root Directory: repo root
- Build Command: default `next build`
- Install Command: default `npm install`
- Output Directory: leave blank

Do not use a subdirectory. This repository is not a monorepo and `package.json` lives at the root.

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

Optional client-side Stripe key:

```bash
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=
```

## Deployment notes

- Missing Supabase env vars should not block the build, but signed-in coach flows will fail closed and auth/verification persistence will become unavailable.
- Missing `STRIPE_SECRET_KEY` should not block the build, but checkout routes will return configuration errors.
- The price ID variables are optional overrides; the app falls back to built-in price_data when they are not set.
- `NEXT_PUBLIC_APP_URL` should be set in production so Stripe success and cancel redirects resolve correctly.
- The Stripe webhook route is currently a placeholder, so billing lifecycle work is not production-complete yet.
- Node is pinned to `22.x` in `package.json` for predictable Vercel builds.

See [`docs/architecture/restructure-plan.md`](docs/architecture/restructure-plan.md) for the active restructure branch and extraction guardrails.

## Debug tools

- `/simulations` for FM simulation lab
- `/dev/fm-inference` for inference mode and signal debugging
