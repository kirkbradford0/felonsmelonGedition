# FelonsMelon Restructure Plan

## Current source of truth
- Deployable truth branch: `main`
- Restructure branch: `restructure/dashboard-shell`
- Canonical remote for this effort: `origin` -> `https://github.com/kirkbradford0/felonsmelonkirkbradford0gmail.git`

## Dashboard spine
- `src/app/dashboard/page.tsx` is the routed source of truth during the restructure.
- `src/components/fm/FMOperatingDashboard.tsx` is a legacy candidate only.
- No dashboard implementation swap happens before extraction slices prove out.

## Phase order
1. Branch and runtime truth
2. Dashboard shell scaffold
3. Hydration extraction
4. Routing extraction
5. Selector extraction

## Guardrails
- Preserve behavior while reducing blast radius.
- Keep `npm run build` and `npm run lint` green in every PR.
- Extract behavior before replacing architecture.
- Do not mix integration completion with architectural cleanup.
