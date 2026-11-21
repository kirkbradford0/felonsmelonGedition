# FM Recovery Vault Architecture

## Scope
Additive sidecar platform at `/recovery-vault` with:
- worksheet store
- guided module system
- AI process groups
- admin tooling

Existing FM routes remain unchanged.

## Routes
- `/recovery-vault`
- `/recovery-vault/worksheets`
- `/recovery-vault/modules`
- `/recovery-vault/groups`
- `/recovery-vault/admin`

## API Surface
- `GET /api/recovery-vault/dashboard`
- `GET|POST /api/recovery-vault/profile`
- `GET|POST /api/recovery-vault/worksheets`
- `POST /api/recovery-vault/worksheet-pdf`
- `GET|POST /api/recovery-vault/modules`
- `GET|POST /api/recovery-vault/groups`
- `POST /api/recovery-vault/facilitator`
- `GET|POST /api/recovery-vault/admin`

## Data Model (Supabase)
Migration: `supabase/migrations/20260523173000_create_recovery_vault_system.sql`

Tables:
- `recovery_vault_profiles`
- `recovery_vault_worksheet_events`
- `recovery_vault_worksheet_drafts`
- `recovery_vault_module_progress`
- `recovery_vault_group_sessions`
- `recovery_vault_group_memberships`
- `recovery_vault_group_checkins`
- `recovery_vault_reflections`
- `recovery_vault_admin_assets`
- `recovery_vault_purchase_events`

All user-owned tables enforce RLS scoped to `auth.uid()`.

## AI Facilitator Flow
Stages:
- `opening_checkin`
- `guided_discussion`
- `worksheet_integration`
- `weekly_challenge`
- `closing_reflection`

Runtime:
- deterministic facilitator engine in `src/lib/recovery-vault/facilitator.ts`
- stage guidance + regulation move + reflection prompt + worksheet recommendations
- logs facilitator output into reflection history

## Worksheet PDF
- API-backed PDF generation via `pdfkit`
- generated from worksheet prompts + saved digital responses
- endpoint: `POST /api/recovery-vault/worksheet-pdf`

## Stripe-Ready Monetization
- Premium CTA uses existing FM checkout pipeline (`UpgradeButton`, `checkoutKind="fm_plus"`).
- Worksheet pack intent and purchase events are persisted to `recovery_vault_purchase_events`.

## Future Extension Points
- Replace deterministic facilitator with routed model provider
- Add live room transport (websocket/event stream)
- Connect admin assets to published runtime catalogs
- Extend purchase events to full Stripe webhook-backed entitlement sync
