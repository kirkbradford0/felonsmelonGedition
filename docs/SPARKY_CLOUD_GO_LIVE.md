# Sparky Cloud Go-Live (Fast Path)

Use this checklist to get Sparky running in production with durable Supabase storage and OpenAI-backed responses.

## 1) Configure Vercel project env vars

Required for Sparky + auth + persistence:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `OPENAI_API_KEY`
- `OPENAI_COACH_MODEL` (or `OPENAI_MODEL` fallback)
- `NEXT_PUBLIC_APP_URL` (set to your production domain)

Required for CI/CD deploys from GitHub Actions:

- `VERCEL_TOKEN`
- `VERCEL_ORG_ID`
- `VERCEL_PROJECT_ID`

## 2) Run the latest Supabase migration

In Supabase SQL editor, run:

- Apply all pending SQL files under `supabase/migrations/` in timestamp order.
- Ensure `supabase/migrations/20260422103000_create_fm_coach_conversation_schema.sql` is applied (creates `fm_coaches`, `fm_coach_sessions`, `fm_coach_messages`).

## 3) Trigger deploy

- Push to `main`.
- GitHub Action `.github/workflows/vercel-deploy.yml` runs tests, build, then deploys to production.

## 4) Verify production Sparky end-to-end

Follow:

- `docs/FM_PRODUCTION_SPARKY_VERIFICATION.md`

Minimum pass conditions:

- `/coaches/sparky` (or `/app/coach`) shows `Storage: supabase` for signed-in user.
- New rows appear in `public.fm_coach_sessions` and `public.fm_coach_messages`.
- Refresh keeps the thread.
