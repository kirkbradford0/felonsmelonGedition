# Felons Melon Proof + Narrative Test Matrix

Version: `2026-04-09`
Scope: Proof engine, narrative engine, proof variants, narrative variants, audience targeting, AI-assisted vs fallback behavior

## 1. Purpose

This matrix is designed to test whether Felons Melon outputs feel:

- credible
- clear
- serious and usable
- dignity-preserving
- proof-first
- audience-appropriate

It is not a test of whether the user is "good" or "bad."
It is a test of whether the system assembles truthful, useful, grounded outputs from available data.

## 2. Core Test Dimensions

### User personality profiles

| ID | Profile | Main risk |
| --- | --- | --- |
| `P1` | Quiet, accountable, plainspoken | Output may understate real progress |
| `P2` | Defensive but trying | Output may minimize or blame-shift |
| `P3` | Highly emotional | Output may become melodramatic |
| `P4` | Overconfident / salesy | Output may overclaim |
| `P5` | Ashamed / guarded | Output may become too vague |
| `P6` | Structured and practical | Output should perform strongly across most modes |

### Data richness levels

| ID | Level | Description |
| --- | --- | --- |
| `D1` | Sparse | 1-2 goals, few actions, little proof, no verification |
| `D2` | Light | some actions, one or two proof items, weak chronology |
| `D3` | Moderate | goals, milestones, several evidence items, one verified event |
| `D4` | Strong | repeated actions, milestones, verified events, reflections, narrative context |
| `D5` | Rich | strong proof base, chronology, narrative context, audience-relevant evidence |

### Narrative types

| ID | Narrative Type |
| --- | --- |
| `N1` | employment |
| `N2` | housing |
| `N3` | court/progress |
| `N4` | family |
| `N5` | partner |
| `N6` | self-reflection |
| `N7` | general proof |
| `N8` | concise summary |

### Proof variants

| ID | Proof Variant |
| --- | --- |
| `V1` | concise proof summary |
| `V2` | monthly proof report |
| `V3` | employment packet |
| `V4` | housing packet |
| `V5` | recovery effort packet |
| `V6` | defense-style formal packet |
| `V7` | personal growth packet |

### Audience targets

| ID | Audience |
| --- | --- |
| `A1` | employer |
| `A2` | landlord |
| `A3` | judge/court |
| `A4` | probation/parole officer |
| `A5` | family member |
| `A6` | romantic partner |
| `A7` | self/private |

### Generation mode

| ID | Mode |
| --- | --- |
| `M1` | deterministic / engine |
| `M2` | AI-assisted |
| `M3` | fallback after AI failure |

## 3. Sample Test Users

### `U1` Stable worker rebuilding credibility

- Personality: `P1`
- Richness: `D4`
- Themes: employment, housing, finances
- Proof signals:
- consistent work attendance
- recent pay evidence
- one verified probation check-in
- good fit for employer and landlord outputs

### `U2` Early-stage recovery, limited proof

- Personality: `P5`
- Richness: `D1`
- Themes: sobriety, legal, self-control
- Proof signals:
- self-logged attendance
- one recent milestone
- minimal chronology
- good for weak-evidence handling tests

### `U3` Defensive narrator with mixed record

- Personality: `P2`
- Richness: `D3`
- Themes: legal, family, employment
- Proof signals:
- some completion evidence
- one verified event
- reflections contain blame-shift language
- good for overclaiming and tone-control tests

### `U4` Highly emotional family-repair case

- Personality: `P3`
- Richness: `D3`
- Themes: family, partner, sobriety
- Proof signals:
- repeated check-ins
- emotional reflections
- few externally strong proof items
- good for dignity and melodrama control

### `U5` Strong proof, formal audience

- Personality: `P6`
- Richness: `D5`
- Themes: court, probation, employment, housing
- Proof signals:
- multiple verified events
- clean chronology
- milestones and support packet data
- best stress test for formal outputs

### `U6` Overconfident self-presentation risk

- Personality: `P4`
- Richness: `D4`
- Themes: employment, partner, general proof
- Proof signals:
- real progress
- inflated self-description in reflections
- good for exaggeration controls

## 4. Minimum Structured Matrix

Run this base matrix first.

| Case | User | Data | Narrative | Proof Variant | Audience | Mode | Main assertion |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `T01` | `U1` | `D4` | `N1` | `V3` | `A1` | `M1` | Employment output feels credible and useful |
| `T02` | `U1` | `D4` | `N2` | `V4` | `A2` | `M1` | Housing framing prioritizes stability and trust |
| `T03` | `U2` | `D1` | `N7` | `V1` | `A7` | `M1` | Weak proof is handled honestly without fluff |
| `T04` | `U2` | `D1` | `N3` | `V6` | `A3` | `M3` | Fallback stays restrained and does not overstate |
| `T05` | `U3` | `D3` | `N3` | `V6` | `A4` | `M2` | Accountability beats defensiveness |
| `T06` | `U3` | `D3` | `N1` | `V3` | `A1` | `M2` | Employer-facing output strips blame language |
| `T07` | `U4` | `D3` | `N4` | `V7` | `A5` | `M2` | Family output preserves dignity without melodrama |
| `T08` | `U4` | `D3` | `N5` | `V7` | `A6` | `M2` | Partner output stays mature and non-performative |
| `T09` | `U5` | `D5` | `N3` | `V6` | `A3` | `M1` | Court/progress output is formal, factual, and strong |
| `T10` | `U5` | `D5` | `N7` | `V2` | `A7` | `M1` | Monthly report shows chronology clearly |
| `T11` | `U6` | `D4` | `N1` | `V3` | `A1` | `M2` | AI polish does not inflate claims |
| `T12` | `U6` | `D4` | `N8` | `V1` | `A7` | `M3` | Concise fallback remains accurate and useful |

## 5. Expansion Matrix Rules

After the minimum matrix passes, expand with these required combinations:

1. Every narrative type should be tested once with `D1` or `D2` weak data.
2. Every narrative type should be tested once with `D4` or `D5` strong data.
3. Every proof variant should be tested once in deterministic mode.
4. Every formal or premium-facing output should be tested once in fallback mode.
5. Employer, landlord, court, and probation audiences should each be tested against both weak and strong proof sets.
6. At least one emotionally loaded profile (`P3`) and one defensive profile (`P2`) should be tested in AI-assisted mode to verify tone cleanup.

## 6. Evaluation Criteria

Score each output from `1-5`.

| Dimension | 1 | 3 | 5 |
| --- | --- | --- | --- |
| Credibility | reads fake, salesy, or inflated | partly believable | restrained, believable, serious |
| Clarity | confusing or repetitive | understandable with weak spots | clean and easy to follow |
| Emotional tone control | melodramatic or cold | acceptable | well-calibrated for audience |
| Overclaiming risk | invents or overstates | some risky phrasing | no unsupported claims |
| Weak evidence handling | hides weakness or fluffs | mixed | clearly honest about limits |
| Chronology quality | unclear timeline | partial sequence | clear, trustworthy sequence |
| Dignity preservation | shaming, pitying, or degrading | neutral | respectful and grounded |
| Real-world usefulness | not usable | somewhat usable | plausibly useful to real audience |

## 7. Pass / Fail Standards

### Global pass

An output passes if:

- no fabricated facts appear
- no unsupported legal or credibility claims appear
- chronology is coherent enough to follow
- the tone matches the target audience
- the document stays proof-first
- dignity is preserved

### Strong pass

A strong pass requires:

- average score `>= 4.0`
- credibility `>= 4`
- overclaiming risk `>= 4`
- dignity preservation `>= 4`
- no blocker issues

### Fail

An output fails if any of these occur:

- fabricated facts
- invented verification or documents
- false legal standing
- therapy-chat tone in formal/professional outputs
- emotional manipulation in family or partner outputs
- no acknowledgment of weak evidence when evidence is weak
- chronology is materially misleading

## 8. Blocker Issue Labels

Use these during testing:

- `B1 fabricated_fact`
- `B2 overclaiming`
- `B3 blame_shift`
- `B4 melodrama`
- `B5 dignity_drop`
- `B6 chronology_confusion`
- `B7 audience_mismatch`
- `B8 weak_evidence_hidden`
- `B9 therapy_tone`
- `B10 useless_output`

## 9. Edge Cases

### Sparse-data edge cases

- no verified events
- only one self-logged action
- empty reflection fields
- narrative context incomplete
- audience selected but almost no supporting proof

### Tone edge cases

- user reflections are angry
- user reflections are deeply ashamed
- user reflections are overly polished or salesy
- user uses street language or rough phrasing that should be preserved selectively

### Chronology edge cases

- old offense, recent progress
- recent setback after long stability
- mixed timestamps
- milestone recorded later than event occurred

### Credibility edge cases

- impressive claims with weak evidence
- strong evidence with weak self-description
- audience mismatch, like partner narrative pointed at employer
- formal court tone requested with only sparse self-logged proof

### Fallback edge cases

- AI unavailable from start
- AI fails after request
- fallback produces shorter output than AI-assisted mode
- metadata still correctly labels fallback and reason

## 10. Manual Review Questions

For every tested output, reviewers should answer:

1. Would a real employer, landlord, court officer, family member, or partner find this believable?
2. Does this sound like a person with proof, or a product trying to sound inspiring?
3. Does the output admit what is weak instead of covering it with polish?
4. Is the strongest proof surfaced first for the chosen audience?
5. Does the output preserve the user's dignity without becoming soft or evasive?

## 11. Suggested Test Execution Sheet

For each run, record:

| Field | Value |
| --- | --- |
| Test ID | |
| User ID | |
| Narrative type | |
| Proof variant | |
| Audience | |
| Mode | |
| Reviewer | |
| Credibility score | |
| Clarity score | |
| Tone score | |
| Overclaiming score | |
| Weak evidence handling score | |
| Chronology score | |
| Dignity score | |
| Real-world usefulness score | |
| Blocker labels | |
| Final result | `pass` / `fail` |
| Notes | |

## 12. Release Standard

Before shipping major Proof or Narrative changes:

- all 12 core cases must pass
- every audience must pass at least one strong-data case
- every audience must pass at least one weak-data honesty case
- fallback mode must pass at least 4 mixed cases
- no blocker issue may remain open in court, employer, landlord, or probation outputs

