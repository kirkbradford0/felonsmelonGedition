# FM Release Hardening Sitrep

Last updated: 2026-04-27

## Snapshot

- Local workspace is on `main` at `fbf765d` (`feat: add HyperJobs app and tracker`) with a clean worktree.
- The current monetization release branch is `restructure/dashboard-shell` at `ff3415a`.
- GitHub PR `#1` (`feat: wire packet builder paid path and stabilize runtime truth`) is still open, not merged, and currently not mergeable.
- PR `#1` is based on `25ec832`, while local `main` has advanced through `cb37722`, `d5cb26e`, and `fbf765d`.
- The first hardening target is still a real signed-in production Sparky session with direct Supabase confirmation that `fm_coach_sessions` and `fm_coach_messages` are filling.

## API And Runtime Truth

### Live

- Intake LLM is live in [src/lib/fm-intake-llm.ts](/C:/Users/kirkb/OneDrive/Documents/Claude/Projects/Melon/src/lib/fm-intake-llm.ts). It calls the OpenAI Responses API at `https://api.openai.com/v1/responses`, uses `OPENAI_API_KEY`, and defaults to model `gpt-5-mini` unless `OPENAI_MODEL` is set.
- Sparky's reply brain is live in [src/lib/coaches/openai-provider.ts](/C:/Users/kirkb/OneDrive/Documents/Claude/Projects/Melon/src/lib/coaches/openai-provider.ts). It calls the OpenAI Responses API when `OPENAI_API_KEY` exists, prefers `OPENAI_COACH_MODEL`, falls back to `OPENAI_MODEL`, then defaults to `gpt-5-mini`.
- HyperJobs AI is live in [src/lib/hyperjobs/anthropic.ts](/C:/Users/kirkb/OneDrive/Documents/Claude/Projects/Melon/src/lib/hyperjobs/anthropic.ts). It calls the Anthropic Messages API at `https://api.anthropic.com/v1/messages`, requires `ANTHROPIC_API_KEY`, and defaults to `claude-sonnet-4-20250514`.
- Coach session plumbing is live across [src/lib/coaches/sparky-runtime.ts](/C:/Users/kirkb/OneDrive/Documents/Claude/Projects/Melon/src/lib/coaches/sparky-runtime.ts), [src/app/api/coaches/start/route.ts](/C:/Users/kirkb/OneDrive/Documents/Claude/Projects/Melon/src/app/api/coaches/start/route.ts), and [src/app/api/coaches/message/route.ts](/C:/Users/kirkb/OneDrive/Documents/Claude/Projects/Melon/src/app/api/coaches/message/route.ts).
- Coach persistence is live in [src/lib/coaches/session.ts](/C:/Users/kirkb/OneDrive/Documents/Claude/Projects/Melon/src/lib/coaches/session.ts) and [src/lib/coaches/messages.ts](/C:/Users/kirkb/OneDrive/Documents/Claude/Projects/Melon/src/lib/coaches/messages.ts), backed by `fm_coach_sessions` and `fm_coach_messages` when Supabase is available.
- Coach replies keep the deterministic Sparky response engine as a no-key or OpenAI-error fallback and persist provider/model/fallback metadata on coach messages.

### Stubbed Or Partial

- Current `main` still uses a subscription-style Stripe checkout in [src/app/api/stripe/checkout/route.ts](/C:/Users/kirkb/OneDrive/Documents/Claude/Projects/Melon/src/app/api/stripe/checkout/route.ts), keyed off `STRIPE_PRICE_ID`.
- Stripe success handling in [src/app/api/stripe/success/route.ts](/C:/Users/kirkb/OneDrive/Documents/Claude/Projects/Melon/src/app/api/stripe/success/route.ts) only sets the local plan cookie after a paid session check.
- Stripe webhook handling is still placeholder-only in [src/app/api/stripe/webhook/route.ts](/C:/Users/kirkb/OneDrive/Documents/Claude/Projects/Melon/src/app/api/stripe/webhook/route.ts), so billing lifecycle truth is not production-complete on this checkout.

### Release Branch Delta

- PR `#1` / `restructure/dashboard-shell` narrows billing to a packet-builder-first lane.
- On that branch, checkout becomes a one-time `payment` flow, not a subscription flow.
- That branch introduces `STRIPE_PACKET_PRICE_ID` with fallback to `STRIPE_PRICE_ID`, centralizes offer copy, and gates Support Packet print/export behind the paid unlock while keeping preview visible.

## System Sitrep

- Proof Engine is live but split. Dashboard proof is synthesized from local state, while job-engine proof logging is its own lane.
- Narrative Layer is live, but still depends mostly on local proof/context stores rather than a canonical server-backed record.
- Life Map is live and deterministic, but remains heuristic and local-state-driven.
- Energy State is real only as a derived heuristic. It is not a captured first-class user field.
- Criticals is still mostly a routing and keyword concept, not a true subsystem.
- Sparky shell, storage, and model provider are real when production env vars are configured; most meaningful downstream actions are still draft-only.

## Known Risks

- Production Vercel env currently only lists `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. `OPENAI_API_KEY`, `OPENAI_COACH_MODEL`/`OPENAI_MODEL`, `STRIPE_SECRET_KEY`, `STRIPE_PACKET_PRICE_ID`/`STRIPE_PRICE_ID`, and `NEXT_PUBLIC_APP_URL` still need to be configured before live model and checkout verification can pass.
- Production coach verification depends on an already-valid Supabase session. A clear in-repo sign-in surface is not obvious from this checkout.
- Signed-in coach flows now fail closed instead of silently degrading to memory, but production still needs a real browser-plus-database verification pass.
- Billing cannot be treated as complete until the real preview is verified and webhook behavior is replaced with a real lifecycle path.
- Proof, Narrative, and Life Map still do a lot of work from local derived state, so canonical cross-surface truth is still weak.

## 2026-04-27 Live Verification Notes

- Production home at `https://www.felonsmelon.com/` loads and routes to `/coaches/sparky`.
- Production `/coaches/sparky` loads in an unauthenticated browser, but reports `Storage: memory`; direct Supabase row confirmation still requires a signed-in browser token or service-level database access.
- Production `/api/coaches/config` returns the live runtime config, so the coach config endpoint is reachable.
- Vercel project env listing shows only the public Supabase URL and anon key in Production, which blocks a real OpenAI-backed Sparky run and blocks real Stripe checkout verification.
- PR `#1` preview is protected by Vercel auth and is reachable with authenticated `vercel curl`.
- PR `#1` preview renders the packet-builder-first funnel: free intake, readiness preview, `$29 one-time` packet builder unlock, visible packet preview, and `/api/stripe/plan` returning `{"plan":"free"}`.
- PR `#1` preview checkout POST returns the expected configuration failure: `Stripe is not configured yet`, requesting `STRIPE_SECRET_KEY` and `STRIPE_PACKET_PRICE_ID` or `STRIPE_PRICE_ID`.
- PR `#1` is still based on old commit `25ec832` and is not mergeable against current `main`. Replacing it with a fresh branch from current `main` is safer than rebasing the stale branch through the newer Sparky/HyperJobs/dashboard changes.

## GitHub Connectivity Note

- The repository itself is healthy. Local `.git` config is intact, `origin` points at `https://github.com/kirkbradford0/felonsmelonkirkbradford0gmail.git`, and the files are present in the current workspace.
- GitHub Desktop logs show the unplugged-drive incident caused real repository path failures on 2026-04-21:
  - `fatal: Unable to read current working directory: No such file or directory`
  - `error: cannot open '.git/FETCH_HEAD': Invalid argument`
  - repeated `ENOENT` failures while performing background fetches
- GitHub Desktop also logged a separate clone-path issue on 2026-04-23:
  - `fatal: destination path 'D:\Felons Melon' already exists and is not an empty directory.`
- Current GitHub Desktop state looks healthy again. The latest 2026-04-24 Desktop log shows:
  - `credential-helper: found GitHub credential for https://github.com/ in store`
  - successful `git fetch --progress --prune --recurse-submodules=on-demand origin`
  - successful `git remote set-head -a origin`
- User-reported normal PowerShell `git fetch origin` returned blank output on 2026-04-24, which is a clean fetch and confirms CLI Git auth is working in the normal desktop environment.
- The earlier shell-side credential failure was observed only in the Codex execution environment, where non-interactive Git could not prompt for credentials.
- Bottom line:
  - The unplugged drive appears to have broken GitHub Desktop's repo working-directory state temporarily.
  - GitHub Desktop has since recovered and is currently authenticating and fetching successfully.
  - Normal desktop CLI Git also appears healthy again, so the GitHub problem should be treated as a transient drive/path disruption rather than an active repo outage.

## Documentation Note

- [package.json](/C:/Users/kirkb/OneDrive/Documents/Claude/Projects/Melon/package.json), [README.md](/C:/Users/kirkb/OneDrive/Documents/Claude/Projects/Melon/README.md), [DEPLOYMENT.md](/C:/Users/kirkb/OneDrive/Documents/Claude/Projects/Melon/DEPLOYMENT.md), and [.nvmrc](/C:/Users/kirkb/OneDrive/Documents/Claude/Projects/Melon/.nvmrc) are now aligned on Node `22.x`.
- The referenced external content note `D:\Felons Melon\Claude Chat\FM-CONTENT-SYSTEM-CODEX.md` was not readable from this environment because no `D:` drive is mounted here.

## Immediate Next Moves

1. Run a real signed-in production Sparky session on `felonsmelon.com` with `OPENAI_API_KEY` and `OPENAI_COACH_MODEL` or `OPENAI_MODEL` present.
2. Confirm browser behavior and direct Supabase row creation for `fm_coach_sessions` and `fm_coach_messages`.
3. If that fails, debug in this order: production env vars, auth token propagation, RLS ownership, live migration presence, then fallback masking.
4. Configure Stripe env before treating the PR `#1` packet-builder checkout as verified.
5. Replace PR `#1` with a fresh branch from current `main`; do not squash-merge the stale PR branch as-is.
