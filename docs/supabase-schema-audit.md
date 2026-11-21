# Supabase Schema Audit

Last updated: 2026-04-18

## Source-Controlled Baseline

The app currently calls Supabase directly for one table:

- `verification_records`

The baseline migration in `supabase/migrations` creates that table, indexes the lookup fields used by the app, and enables RLS with authenticated owner-only insert/read/update policies.

## Inferred From Code

- `src/lib/supabase.ts` creates the browser Supabase client from `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- `src/lib/fmkb-verification-db.ts` reads, writes, and updates `verification_records`.
- `src/types/fmkb-verification.ts` defines the verification record shape.
- `src/lib/fmkb-storage.ts` keeps `security_events` and sensitive blobs in localStorage only; no Supabase table is currently called for those records.

## Unknown Or Stubbed

- Live database table existence has not been verified from this repo.
- Live RLS state has not been verified against Supabase.
- The public `/verify/[code]` flow currently attempts a browser-client lookup by code. The source-controlled RLS baseline does not open public table reads because that would risk public table leakage.
- If public code verification must read remote records, add a server-mediated route or a narrowly scoped database function in a future pass.
- The previously referenced "9 tables built" state is not represented by local migration files in this checkout.
