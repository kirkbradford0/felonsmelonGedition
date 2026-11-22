# FM Worksheet Backend: Spec

Code: `fm-backend.ts` · Real trace: `example-payload.json` (run `npx tsx fm-backend.ts`)

## 1. Shared model

| Entity | Purpose | Key fields |
|---|---|---|
| `SessionContext` | One per `session_id`. Holds `facts` any module can read | `session_id, user_id, facts, run_ids, link_ids` |
| `WorksheetRun` | One module execution | `run_id, module, input, output, context_refs[], linked_modules[], next_recommended_tool, attribution` |
| `CrossLink` | Edge: data flowed `from_run` → `to_run` | `from_run_id, to_run_id, kind (feeds/informs/flags), fields[]` |
| `BotNodeAttribution` | Pin bot tree + revenue attribution | `bot_id, parent_bot_id, tree_depth, first_sale_unlocked, pin_id, board_id, utm_source/medium/campaign` |

**Write rule:** every handler writes its outputs to `session.facts` (`runway_days`, `opening_line`, `hard_boundary`, ...).
**Read rule:** a handler looks up the latest run of the other modules in the same `session_id`, lists them in `context_refs`, and writes a `CrossLink` naming exactly which fields it used.
No user re-entry: the Translator pulls the opening line and boundary from `hard_letters`; `hard_letters` pulls runway from `burn_rate`.

## 2. Modules

### burn_rate (deterministic)
- `weekly_total = Σ must_pays` · `daily_burn = weekly_total / 7` · `runway_days = cash_on_hand / daily_burn` (null if burn is 0)
- Scenario A/B/C/D: `new_BR = max(0, weekly_total + weekly_change) / 7`, plus `new_runway_days` and `days_gained`
- Status: red < 7 days, yellow < 21, green otherwise
- 48h action: best scenario by days gained, else "list bills due in 7 days, call the biggest first"
- Hands off: red → `hard_letters`, yellow → `comm_translator`, green → none

### hard_letters (structured mapping)
- In: `counterpart, power, my/their_responsibility[], my/their_fears[], hard_boundary (verb phrase), open_door, money_involved`
- Out: `map`, 2-sentence `opening_line` ("I own my part: X. I'm open to Y, but I won't Z."), `money_reality` (from burn_rate when `money_involved`), `warnings[]`
- Pulls: latest `burn_rate` if money is involved. If none exists, `next_recommended_tool = burn_rate`
- Hands off: → `comm_translator`

### comm_translator (pipeline)
1. Split draft into sentences → drop heat/blame, extract **facts** (amounts, dates, ordinals), extract **one ask** (fallback: the desired outcome)
2. Seed from `hard_letters` (opening line, boundary) if present
3. Runway is only included when `share_runway: true` (default off: don't hand over your numbers by accident)
4. `buildTranslatorPrompt()` produces the LLM prompt; pass `llm` to use a model, otherwise the deterministic assembler runs
- Flags: `high_stakes` (they hold power or keywords like court/evict/fine/parole). If high stakes and no `hard_letters` run → recommend `hard_letters`; money language with no `burn_rate` run → recommend `burn_rate`

## 3. Bot tree gate
`canSpawn(bot)` = `first_sale_unlocked && tree_depth < 3`. Root depth is 1. `spawnChild` throws with a plain-language reason otherwise; `recordFirstSale` flips the gate. Attribution fields ride on every `WorksheetRun`, so Pin → worksheet → sale joins on `bot_id/pin_id/utm_campaign`.

## 4. Persistence note
`Store` is in-memory. For Supabase: tables `sessions`, `worksheet_runs` (jsonb input/output), `cross_links`, `bot_nodes`; index `worksheet_runs(session_id, module, created_at desc)`.
