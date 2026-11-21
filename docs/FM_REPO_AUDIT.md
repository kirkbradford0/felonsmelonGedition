# FM Repo Truth Audit

Audit captured on: 2026-04-16, local timezone `America/Denver`.

## Repo Identity

| Item | Truth |
| --- | --- |
| Current working directory | `C:\Users\kirkb\OneDrive\Documents\Claude\Projects\Melon` |
| True app root | `C:\Users\kirkb\OneDrive\Documents\Claude\Projects\Melon` |
| `package.json` location | `C:\Users\kirkb\OneDrive\Documents\Claude\Projects\Melon\package.json` |
| `.git` location | `C:\Users\kirkb\OneDrive\Documents\Claude\Projects\Melon\.git` |
| Current branch | `launch-safe-intake-build` |
| Upstream for current branch | None configured |
| Remote GitHub URL | `https://github.com/kirkbradford1/feLonsmelon100.git` |

## Branches

All local and remote-tracking branches shown by Git:

```text
launch-safe-intake-build
main
origin/main
```

## Remotes

```text
origin  https://github.com/kirkbradford1/feLonsmelon100.git (fetch)
origin  https://github.com/kirkbradford1/feLonsmelon100.git (push)
```

## Working Tree State

Working tree is dirty.

Important note: `git fetch origin` and `git ls-remote --heads origin` both returned exit code `1` with no useful output in this environment, so live GitHub freshness could not be revalidated during this audit. The ahead/behind information below is based on the existing local `origin/main` remote-tracking ref.

Current branch does not track an upstream branch. Compared to local `origin/main`, `HEAD` is:

```text
ahead: 1
behind: 0
```

Local-only commit relative to local `origin/main`:

```text
c2ef8d8 Launch-safe intake flow and build cleanup
```

## Modified Tracked Files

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

## Untracked Files And Folders

This list was captured before writing this audit document set. The audit files themselves are also local/untracked unless committed later.

```text
AGENTS.md
PROOF_NARRATIVE_TEST_MATRIX.md
docs/FM_MASTER_PLAN.md
docs/HARNESS_RECALL.md
docs/KNOWN_ISSUES.md
docs/SPARKY_MANUAL.md
public/fm-icon.svg
public/sw.js
src/app/api/coaches/config/route.ts
src/app/api/coaches/message/route.ts
src/app/api/coaches/session/[sessionId]/route.ts
src/app/api/coaches/start/route.ts
src/app/apple-icon.tsx
src/app/coaches/[coachId]/page.tsx
src/app/coaches/page.tsx
src/app/employment/page.tsx
src/app/event-ledger/page.tsx
src/app/fm-tools/[tool]/page.tsx
src/app/fm-tools/page.tsx
src/app/learning-markets/page.tsx
src/app/manifest.ts
src/app/my-profile/page.tsx
src/app/narrative/page.tsx
src/app/partners/conflict-styles/page.tsx
src/app/partners/dashboard/page.tsx
src/app/partners/love-languages/page.tsx
src/app/partners/page.tsx
src/app/partners/recovery-relationships/page.tsx
src/app/partners/setup/page.tsx
src/app/pro/defense-letter/page.tsx
src/app/proof/monthly/page.tsx
src/app/proof/page.tsx
src/app/record-context/page.tsx
src/app/resources/page.tsx
src/app/settings/page.tsx
src/app/simulations/page.tsx
src/components/coaches/AnimatedWordMessage.tsx
src/components/coaches/CoachConversationPage.tsx
src/components/coaches/CoachMessageBubble.tsx
src/components/coaches/CoachRuntimeControls.tsx
src/components/coaches/CoachThread.tsx
src/components/coaches/CoachTypingBubble.tsx
src/components/coaches/CoachesHome.tsx
src/components/coaches/FMCoachesButton.tsx
src/components/coaches/useCoachRuntimeConfig.ts
src/components/employment/ApplicationOutput.tsx
src/components/employment/FollowUpPanel.tsx
src/components/employment/InterviewPrepPanel.tsx
src/components/employment/JobInputCard.tsx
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
src/components/fm/document/FMDocumentSection.tsx
src/components/fm/document/FMDocumentShell.tsx
src/components/fm/document/FMDocumentSignatureBlock.tsx
src/components/fm/document/index.ts
src/components/fm/useFMShellState.ts
src/components/partners/PartnersModuleCard.tsx
src/components/partners/PartnersSectionCard.tsx
src/components/partners/PartnersShareCard.tsx
src/components/pwa/PwaInstallPrompt.tsx
src/components/pwa/PwaRegistration.tsx
src/components/record-context/DefenseLetterBuilder.tsx
src/components/record-context/FMNarrativePage.tsx
src/components/record-context/NarrativeWorkspacePage.tsx
src/components/record-context/RecordContextPrintShell.tsx
src/components/record-context/RecordContextWorkspace.tsx
src/components/record-context/ScenarioNarrativeEngine.tsx
src/lib/coaches/catalog.ts
src/lib/coaches/config.ts
src/lib/coaches/get-provider.ts
src/lib/coaches/memory-store.ts
src/lib/coaches/messages.ts
src/lib/coaches/openai-provider.ts
src/lib/coaches/provider.ts
src/lib/coaches/runtime.ts
src/lib/coaches/server-client.ts
src/lib/coaches/session.ts
src/lib/employment/fm-application-builder.ts
src/lib/employment/fm-employment-engine.ts
src/lib/employment/fm-followup-generator.ts
src/lib/employment/fm-interview-prep.ts
src/lib/employment/fm-job-parser.ts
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
src/lib/fm-prompt-library/index.ts
src/lib/fm-prompt-library/narratives.ts
src/lib/fm-prompt-library/shared.ts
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
supabase/migrations/20260414000000_fm_coaches.sql
tsconfig.tsbuildinfo
```

## Last 15 Commits

Only 5 commits are present in current local history:

```text
c2ef8d8 Launch-safe intake flow and build cleanup
beb7237 Add support packet slice and refine app flows
18094f8 Add verification system and current FM build state
0919c41 Remove .next build artifacts
e7b1c8f FM core engine v1: inference, action feedback, weighting, priority, context
```

