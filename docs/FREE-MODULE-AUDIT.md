# FM Free Module Audit + Live Entrance Flow

**Date:** June 7, 2026  
**Site:** https://www.felonsmelon.com  
**Branch:** main (post entrance-flow ship)

---

## Free module inventory (live)

| Surface | Route | Tier | Auth | Notes |
|---------|-------|------|------|-------|
| Landing CTA | `/` → `/onboarding` | Free | Signup required | Primary v2 entrance |
| Nikola intro (legacy) | `/start` → `/start/gender` | Free | Yes | Parallel path — v2 hub preferred |
| Onboarding gates | `/onboarding/*` | Free | Yes | Consent → Nikola → Sparky → Quarantine → A/B/C |
| Module registry | `/modules`, `/modules/[n]` | Free | Yes | **21 modules** in `ModuleRegistry.ts` |
| Recovery vault | `/recovery-vault` | Free | Partial | Worksheets + guided modules |
| Tools hub | `/tools` | Free | Mixed | Links to proof, packet, employment |
| Proof (basic) | `/proof` | Free | Yes | `basic-proof-export` on free plan |
| Support packet hub | `/support-packet` | Free | Mixed | Public intake preview |
| Coaches | `/coaches` | Free | Yes | Sparky / Nikola / Adaptive |
| Tour | `/tour` | Free | No | Preview only |
| Job engine | `/job-engine`, `/employment` | Free | Yes | Engine B downstream |
| Pricing | `/pricing` | — | No | Shows Pro/Premium/ULTRA |

### v2 skill modules (catalog IDs H–M)

Python, JavaScript/Antigravity, Codex/Claude Code, VS Code, HVAC Plumbing, HVAC Heating/AC — seeded on onboarding complete.

---

## Entrance flow (wired this session)

```text
/ (landing)
  → /signup?next=/onboarding
  → /onboarding/consent?next=/onboarding/nikola
  → /onboarding/nikola          [Engine A — disambiguation + 3 obstacles]
  → /onboarding/sparky          [First session — mirror + one-degree-better]
  → /onboarding/quarantine      [Substance quarantine — blocks modules if active use]
  → /onboarding/intake          [Gate A — remaining ~40 questions]
  → /onboarding/goals           [Gate B — narrative]
  → /onboarding/plan            [Gate C — 7-day plan]
  → /onboarding/reminders
  → /dashboard
```

**Module gate:** `/modules` and `/modules/[n]` require `canAccessModules` (consent + Nikola + Sparky + quarantine).

---

## Gaps closed (659c13f + Week 1)

- Nikola disambiguation at entry (`preDisambiguation` → `inferenceEngine` → `postDisambiguation`)
- Sparky first session after 3-obstacle opening
- Substance quarantine before Gate A intake and all modules
- **Check-in hard block** — `underInfluence=yes` rejects POST; nothing writes to `checkin_sessions`
- **Coach lane doctrine** — Nikola default; jobs/budget/planning → Nikola; recovery → Sparky
- **Tokenized partner links** — `/partner/access/[token]`, 72h expiry, `partner_access_log` heartbeats
- Three deck types: state, investor, employer

## Gaps remaining

- Proxy does not server-enforce consent (client/API status only)
- Legacy `/intake`, `/choose-your-lane` still reachable for authed users
- Supabase migrations must run: `20260607120000_*`, `20260607200000_*`
- `FM_PARTNER_ISSUE_KEY` env for Kirk to issue Jared/Tina links

---

## Stealth partner / investor paths (Part 2)

| Path | Activation | Indexed |
|------|------------|---------|
| `/investors` | Sparky forehead ×5 on landing | No (`robots.txt`) |
| `/invest` | Alias → `/investors` | No |
| `/partner` | `?key=TOKEN` or `/?fm=state&key=TOKEN` | No |
| PIN | `INVESTOR_PIN` env | — |
| Partner token | `PARTNER_ACCESS_TOKEN` env (comma-separated) | — |

**Target contacts:** Jared Garcia (UDC), Tina Carlson (CUCF), state partners, investors.