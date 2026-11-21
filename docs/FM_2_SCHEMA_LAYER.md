# FM 2.0 Schema Layer

Last updated: 2026-04-21

## What This Adds

The migration `supabase/migrations/20260421123000_create_fm_2_core_schema.sql` adds the FM 2.0 foundation for:

- onboarding and user identity
- daily and weekly check-ins
- FM Score and Life Light support tables
- proof, narrative, and monthly reports
- trusted contacts and delivery tracking
- action plans, opportunities, resources, and audit logs
- baseline group/community membership support

## Important Supabase Assumptions

This schema makes one deliberate Supabase-specific adjustment:

- `public.users` is the FM app-layer user table.
- `public.users.id` maps 1:1 to `auth.users.id`.
- password hashes stay inside Supabase Auth and are not duplicated into the public schema.

The migration includes:

- a trigger to create or upsert `public.users` rows when new `auth.users` rows are created
- a backfill insert for existing `auth.users`
- owner-first baseline RLS across the new user-owned tables

## Constraints Included

- one daily check-in per user per date
- one weekly check-in per user per week start date
- one monthly report per user per report month
- one score history row per user per streak date
- one group membership per user per group
- maximum 3 active trusted contacts per user via trigger
- active trusted contact `sort_order` uniqueness per user

## Current Boundary

This is a schema foundation, not a full live workflow migration.

What still needs application work:

- onboarding flows that create and maintain the new records
- Life Light derivation logic from check-ins and factor events
- monthly report generation
- trusted-contact delivery jobs
- forward-facing trusted-contact views and group moderation rules

## Compatibility Note

Earlier feature tables like `fm_debt_profiles`, `fm_jobs`, and related job-engine tables still reference `auth.users(id)` directly.

That is safe because `public.users.id` mirrors `auth.users.id`, but a later cleanup pass may choose to align all future FM tables on one convention.
