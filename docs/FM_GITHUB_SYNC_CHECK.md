# FM GitHub Sync Check

Audit captured on: 2026-04-16, local timezone `America/Denver`.

## Sync Verdict

GitHub is not fully proven synced.

Reasons:

- Current branch `launch-safe-intake-build` has no upstream configured.
- Existing local Git refs show `HEAD` is 1 commit ahead of `origin/main`.
- Local-only commit relative to local `origin/main`: `c2ef8d8 Launch-safe intake flow and build cleanup`.
- The working tree has modified tracked files.
- The working tree has many untracked files and folders.
- `git fetch origin` and `git ls-remote --heads origin` returned exit code `1` with no useful output, so live remote freshness could not be verified from this environment.

## Specific Checks

| Check | Result |
| --- | --- |
| All committed work pushed | No, not according to local `origin/main`; `c2ef8d8` is ahead of `origin/main`. Live remote verification failed. |
| Local-only commits exist | Yes, relative to local `origin/main`: `c2ef8d8`. |
| Uncommitted changes exist | Yes. Multiple tracked files are modified. |
| Untracked files exist that matter | Yes. Many app routes, components, libraries, docs, public assets, Supabase migration, and type files are untracked. |
| GitHub remote appears correct for FM | Likely, but not fully proven. Remote is `https://github.com/kirkbradford1/feLonsmelon100.git`, which appears FM-related by name. |
| Current branch has upstream | No. |
| Remote branch for current branch visible locally | No. Only `origin/main` is visible as a remote-tracking branch. |

## Deployment-Critical File Presence

| File / area | Present locally? | Tracked by Git? | Notes |
| --- | --- | --- | --- |
| `package.json` | Yes: `C:\Users\kirkb\OneDrive\Documents\Claude\Projects\Melon\package.json` | Yes, modified | App name is `melon`; scripts include `dev`, `build`, `start`, `lint`. |
| `next.config.*` | No | No | No `next.config.*` exists at repo root. Build can still work without one if defaults are enough. |
| `tsconfig.json` | Yes: `C:\Users\kirkb\OneDrive\Documents\Claude\Projects\Melon\tsconfig.json` | Yes | Present at app root. |
| `vercel.json` | No | No | No `vercel.json` exists at repo root. |
| `src/app` or `app` directory | Yes: `src/app` | Partially | Some original routes are tracked; many current app routes are untracked. No root `app` directory exists. |
| Supabase-related files | Yes | Partially | `src/lib/supabase.ts` is tracked; `supabase/migrations/20260414000000_fm_coaches.sql` is untracked. |
| Stripe-related files | Yes | Yes | Stripe API routes exist under `src/app/api/stripe`; `stripe` dependency exists in `package.json`. |
| `docs` folder | Yes | No, based on current status | Existing docs are untracked; audit docs are also local until committed. |
| `README.md` | Yes | Yes, modified | Present and modified locally. |
| `.gitignore` | Yes | Yes | Present and tracked. |

## Important Local Work Not On GitHub

Committed but not on local `origin/main`:

```text
c2ef8d8 Launch-safe intake flow and build cleanup
```

Uncommitted modified tracked files:

```text
.env.example
DEPLOYMENT.md
README.md
eslint.config.js
package.json
src/app/api/intake/route.ts
src/app/certificate/page.tsx
src/app/dashboard/page.tsx
src/app/intake/page.tsx
src/app/layout.tsx
src/app/support-packet/intake/page.tsx
src/app/support-packet/page.tsx
src/app/support-packet/preview/page.tsx
src/components/fm/FirstQuestion.tsx
src/components/fm/PrintSheet.tsx
src/components/support-packet/SupportPacketForm.tsx
src/components/support-packet/SupportPacketPreview.tsx
src/components/support-packet/SupportPacketPrintShell.tsx
src/components/support-packet/SupportPacketSectionCard.tsx
src/index.css
src/lib/fm-coach.ts
src/lib/fm-inference.ts
src/lib/fm-user-loop.ts
src/lib/fmkb-storage.ts
src/lib/fmkb-subscription.ts
src/lib/fmkb-verification.ts
src/lib/support-packet-storage.ts
src/types/fmkb-verification.ts
src/types/support-packet.ts
```

Untracked files and folders that matter include:

```text
AGENTS.md
PROOF_NARRATIVE_TEST_MATRIX.md
docs/
public/fm-icon.svg
public/sw.js
src/app/api/coaches/
src/app/apple-icon.tsx
src/app/coaches/
src/app/employment/
src/app/event-ledger/
src/app/fm-tools/
src/app/learning-markets/
src/app/manifest.ts
src/app/my-profile/
src/app/narrative/
src/app/partners/
src/app/pro/
src/app/proof/
src/app/record-context/
src/app/resources/
src/app/settings/
src/app/simulations/
src/components/coaches/
src/components/employment/
src/components/fm/FMOperatingDashboard.tsx
src/components/fm/FMProductPrimitives.tsx
src/components/fm/FMProductShell.tsx
src/components/fm/FMSimulationLab.tsx
src/components/fm/FMSystemPage.tsx
src/components/fm/FMToolPlaceholderPage.tsx
src/components/fm/FMToolsPage.tsx
src/components/fm/GenerationSourceNotice.tsx
src/components/fm/MonthlyProofPacket.tsx
src/components/fm/MonthlyProofPacketSheet.tsx
src/components/fm/PlanFeatureCallout.tsx
src/components/fm/ProofDashboardPage.tsx
src/components/fm/document/
src/components/fm/useFMShellState.ts
src/components/partners/
src/components/pwa/
src/components/record-context/
src/lib/coaches/
src/lib/employment/
src/lib/fm-access.ts
src/lib/fm-audience-strategy.ts
src/lib/fm-benchmark-matrix.ts
src/lib/fm-coaches.ts
src/lib/fm-defense-letter.ts
src/lib/fm-generation-metadata.ts
src/lib/fm-inference-engine.ts
src/lib/fm-intake-llm.ts
src/lib/fm-learning-modules.ts
src/lib/fm-momentum-score.ts
src/lib/fm-monthly-proof-packet.ts
src/lib/fm-narrative-engine.ts
src/lib/fm-next-action.ts
src/lib/fm-plan-features.ts
src/lib/fm-profile-storage.ts
src/lib/fm-prompt-library/
src/lib/fm-proof-engine.ts
src/lib/fm-proof-strength.ts
src/lib/fm-proof-verification.ts
src/lib/fm-recommendations.ts
src/lib/fm-risk-score.ts
src/lib/fm-route-selector.ts
src/lib/fm-scenario-narrative.ts
src/lib/fm-seed-fixtures.ts
src/lib/fm-simulation-pack.ts
src/lib/fm-state-reconciler.ts
src/lib/fm-token-taxonomy.ts
src/lib/partners-storage.ts
src/lib/record-context-storage.ts
src/types/fm-audience-strategy.ts
src/types/fm-defense-letter.ts
src/types/fm-employment-types.ts
src/types/fm-inference.ts
src/types/fm-intake.ts
src/types/fm-monthly-proof-packet.ts
src/types/fm-narrative-engine.ts
src/types/fm-narrative-prompts.ts
src/types/fm-profile.ts
src/types/fm-proof-engine.ts
src/types/fm-seed-fixtures.ts
src/types/partners.ts
src/types/record-context.ts
supabase/
```

Generated/cache-like untracked item:

```text
tsconfig.tsbuildinfo
```

