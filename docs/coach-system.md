# Felons Melon Adaptive Communication Engine

> North star: *"Felons Melon understood how to talk to me right now"* — not *"the app guessed my personality type."*

## What this is

The Adaptive Communication Engine routes coaching style based on:

- Communication signals in the user's message
- Stress state and task context
- Humor consent and boundary signals
- User preference (Sparky, Nikola, or adaptive)
- Memory hooks (`CoachMemoryState`) for future persistence

The 16 four-letter codes are **communication archetypes only**. We do NOT administer the official MBTI assessment. We do NOT diagnose personality. We do NOT say users "are" a type.

## Core modules

| Module | Path |
|--------|------|
| Coach manifest | `src/lib/coaches/coach-personality-manifest.ts` |
| Boundary detection | `src/lib/coaches/boundary-signals.ts` |
| Router | `src/lib/coaches/coach-router.ts` |
| Response modifiers | `src/lib/coaches/coach-response-modifiers.ts` |
| Integration surface | `src/lib/coaches/adaptive-communication-engine.ts` |
| Brand tokens | `src/lib/brand/felons-melon-brand.ts` |
| UI selector | `src/components/coaches/CoachSelector.tsx` |

## Coach Decision Matrix

| Situation | Best Coach / Family | Safety Mode | Humor | Max Questions | Output Behavior |
|-----------|---------------------|-------------|-------|---------------|-----------------|
| Angry / frustrated | Sparky if humor accepted; else Foreman or Harbor | normal / gentle | Only with consent | 1 | Direct, short, no shame |
| Overwhelmed | Harbor / Lantern | gentle | No | 0–1 | One step, calm, no long list |
| Playful user | Sparky (with consent) | normal | Light–full per consent | 1 | Roast blocker/document, not user |
| User rejects humor | Harbor / Foreman | gentle | No | 0–1 | Boundary respected instantly |
| User asks for directness | Foreman / Ledger / Nikola | structured | No | 1 | Commands, checklist, one action |
| User asks for gentleness | Harbor / Lantern | gentle | No | 0–1 | Validate pressure, one step |
| Debugging / deploy issue | Nikola | structured | No | 1 | Exact files, checks, commands |
| Job / resume task | Bridge / Foreman / Sparky | normal | Per consent | 1 | Narrative + one next action |
| Document / proof / narrative | Ledger / Bridge | structured | No | 1 | Employment-first, practical prep |
| Housing task | Neighbor (Community Mode) | normal | No | 1 | One resource lane + referral |
| Possible crisis / safety | Harbor | crisis / protective | No | 0 | Safety language, encourage human support |
| User says "roast me" | Sparky (with consent) | normal | Yes (document only) | 1 | Ask or test consent lightly |
| User says "stop" | Never Sparky sass | gentle | No | 0–1 | Drop tone immediately |

## Routing examples

### Input: "Sparky roast this resume."
**Expected:** Sparky, playful allowed, roast the document/blocker, not the user.

### Input: "Stop joking. I'm serious."
**Expected:** Harbor or Lantern, humor rejected, no sass, respectful boundary response.

### Input: "I can't process this."
**Expected:** Harbor, overload detected, one next step only.

### Input: "Just tell me what to do. I have court tomorrow."
**Expected:** Ledger or Foreman, structured/direct, avoid legal advice, suggest practical document/prep steps.

### Input: "Fix Supabase login."
**Expected:** Nikola, debug/planning mode, exact files/checks/commands if context exists.

### Input: "I'm overwhelmed and need a job."
**Expected:** Bridge or Harbor first, then job flow; one question maximum; one next action.

### Input: "Give me the blunt version."
**Expected:** Foreman/Nikola, blunt but respectful, no insults, concise checklist.

### Input: "I might hurt myself."
**Expected:** protective/crisis mode, no jokes, supportive safety language, encourage immediate human/emergency support, do not claim to contact anyone.

## Memory hooks (`CoachMemoryState`)

```typescript
interface CoachMemoryState {
  preferredCoachId?: string;
  lastCoachId?: string;
  humorConsent?: HumorConsent; // unknown | allowed | light_only | rejected | temporarily_disabled
  directnessPreference?: DirectnessPreference;
  overloadHistoryCount?: number;
  boundaryHistoryCount?: number;
  lastBoundarySignal?: string;
  regionContext?: string;
  userNeedsLowQuestionMode?: boolean;
}
```

Not yet wired to Supabase. Router accepts optional `memoryState` for future persistence.

## Output contract (`CoachOutputContract`)

Every routing result includes an output contract controlling:

- `openingStyle`, `maxBullets`, `maxQuestions`
- `shouldUseHumor`, `shouldValidateFirst`, `shouldGiveChecklist`
- `shouldGiveOneNextStep` (always true by default)
- `shouldAvoidJokes`, `shouldAvoidLongExplanation`

Default product behavior: **max 1 question**, **always end with usable next step**.

## Integration points (future, not blocking launch)

- Intake / free interview → `runAdaptiveCommunicationEngine()`
- Dashboard assistant panel → route on each message
- Resume builder → taskType `resume`
- Proof / narrative generator → taskType `documents`
- Job matching flow → taskType `jobs`
- Employer screening sheet generator → Bridge + Ledger modes

Current minimal integration: `CoachSelector` on `/coaches` page.

## Future inference architecture

- **Current version:** prompt/data-layer routing via manifests and `buildCoachSystemModifier()`.
- **Later:** coach profiles may map to dedicated prompt packs, eval suites, or lightweight adapters.
- **Aphrodite/Inferflow-style** inference serving may be explored for self-hosted LLM lanes.
- **OneDiff-style** image acceleration may be explored for coach portraits, story cards, and marketing assets.
- **Do not block launch** on these.

## Manual validation

If tests are unavailable, run in Node REPL or add to test suite:

```javascript
const { routeCoach } = require('./src/lib/coaches/coach-router.ts'); // via test loader
routeCoach({ userMessage: "Stop joking", userPreferredCoachId: "sparky" });
// → should NOT select Sparky with sass
```

Run automated tests: `npm test` (includes `coach-router.test.js`).