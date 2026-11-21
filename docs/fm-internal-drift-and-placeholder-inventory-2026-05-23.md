# FM Internal Drift + Placeholder Inventory (2026-05-23)

Generated: 2026-05-23 04:55:03 -06:00
Workspace: C:\Users\kirkb\OneDrive\Documents\Claude\Projects\Melon

## A) Explicit Coming-Later / Placeholder / Stub Markers
~~~
src\components\home\FMRebuildOSHomepage.tsx:1142:                        <p className="mt-2 text-sm font-semibold text-slate-900">{item?.title ?? "Coming soon"}</p>
src\lib\fm-outcome-events-server.ts:450:  // TODO(consent_progress_tracking): expose an in-app control before collecting
src\lib\fm-outcome-events-server.ts:452:  // TODO(consent_partner_summary): build an explicit user review step before
src\app\api\sparky\route.ts:78:        text: `[Nikola — coming soon] Heard: "${message.slice(0, 80)}". Nikola will respond here once the OpenAI key is active.`,
src\app\api\sparky\route.ts:79:        provider: "openai-stub",
src\components\fm\FMToolsPage.tsx:19:    status: "Coming later",
src\components\fm\FMToolsPage.tsx:26:    status: "Coming later",
src\components\fm\FMToolsPage.tsx:33:    status: "Coming later",
src\components\fm\FMToolsPage.tsx:40:    status: "Coming later",
src\components\fm\FMToolPlaceholderPage.tsx:29:          eyebrow="Coming later"
src\components\fm\FMSystemPage.tsx:197:            eyebrow="Reserved Surface"
src\components\fm\FMSystemPage.tsx:200:            right={<FMMetaPill tone="neutral">Future module</FMMetaPill>}
src\components\fm\FMSystemPage.tsx:207:                    description: "Coming later.",
src\components\fm\FMSystemPage.tsx:211:                    description: "Coming later.",
src\components\fm\FMSystemPage.tsx:221:                    { label: "Training pathways", description: "Coming later." },
src\components\fm\FMSystemPage.tsx:222:                    { label: "Employer lanes", description: "Coming later." },
src\components\fm\FMSystemPage.tsx:223:                    { label: "Opportunity markets", description: "Coming later." },
src\components\fm\FMSystemPage.tsx:226:                    { label: "Local support", description: "Coming later." },
src\components\fm\FMSystemPage.tsx:227:                    { label: "Program pathways", description: "Coming later." },
src\components\fm\FMSystemPage.tsx:228:                    { label: "Partner modules", description: "Coming later." },
src\app\sparky\page.tsx:232:                    provider="ChatGPT (coming soon)"
src\components\dashboard\FMNarrativeProofCard.tsx:15:  coming_soon: "Coming soon",
src\components\dashboard\FMToolsCard.tsx:28:                    Coming soon
~~~

## B) Local Browser Storage Dependencies (localStorage/sessionStorage)
~~~
src\stores\moduleStore.ts:48:  const raw = window.localStorage.getItem(STORE_KEY);
src\components\coaches\CoachConversationPage.tsx:64:  const existing = window.localStorage.getItem(LOCAL_COACH_USER_ID_KEY);
src\components\coaches\CoachConversationPage.tsx:71:  window.localStorage.setItem(LOCAL_COACH_USER_ID_KEY, created);
src\components\community\FMWallMessagingPage.tsx:124:  const rawValue = window.localStorage.getItem(STORAGE_KEY);
src\components\community\FMWallMessagingPage.tsx:150:  window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ posts, threads }));
src\components\record-context\ScenarioNarrativeEngine.tsx:53:  const existing = JSON.parse(window.localStorage.getItem(key) ?? "[]") as unknown[];
src\components\record-context\ScenarioNarrativeEngine.tsx:63:  window.localStorage.setItem(key, JSON.stringify(next));
src\lib\support-packet-storage.ts:69:  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
src\lib\support-circle\support-circle-state.ts:292:    window.localStorage.getItem(SUPPORT_CIRCLE_STORAGE_KEY) ??
src\lib\support-circle\support-circle-state.ts:293:    window.localStorage.getItem(LEGACY_SUPPORT_CIRCLE_STORAGE_KEY);
src\lib\support-circle\support-circle-state.ts:311:  window.localStorage.setItem(
src\lib\record-context-storage.ts:161:  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
src\components\fm\FMFloatingCoachChat.tsx:77:  const existing = window.localStorage.getItem(LOCAL_FLOATING_COACH_USER_ID_KEY);
src\components\fm\FMFloatingCoachChat.tsx:84:  window.localStorage.setItem(LOCAL_FLOATING_COACH_USER_ID_KEY, created);
src\components\fm\FMFloatingCoachChat.tsx:156:      return window.sessionStorage.getItem(FLOATING_COACH_LANDING_SEEN_KEY) === "1";
src\components\fm\FMFloatingCoachChat.tsx:168:      window.sessionStorage.setItem(FLOATING_COACH_LANDING_SEEN_KEY, "1");
src\app\onboarding\profile\page.tsx:32:    return JSON.parse(window.localStorage.getItem(NARRATIVE_PROFILE_STORAGE_KEY) ?? "{}") as Record<
src\app\onboarding\profile\page.tsx:46:  window.localStorage.setItem(NARRATIVE_PROFILE_STORAGE_KEY, JSON.stringify(answers));
src\components\fm\FoundingNetworkSignup.tsx:83:    window.localStorage.setItem(
src\lib\partners-storage.ts:40:  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
src\components\fm\useSparkySignal.ts:25:    const rawValue = window.localStorage.getItem(SPARKY_SIGNAL_STORAGE_KEY);
src\components\fm\useSparkySignal.ts:74:    window.localStorage.setItem(SPARKY_SIGNAL_STORAGE_KEY, JSON.stringify(persisted));
src\lib\fm-outcome-events-core.test.js:42:    localStorage: {
src\lib\fm-info-release-policy.ts:189:    localStorage.setItem(DEEP_INTAKE_STORAGE_KEY, JSON.stringify(answers));
src\lib\fm-info-release-policy.ts:197:    const raw = localStorage.getItem(DEEP_INTAKE_STORAGE_KEY);
src\app\employment\page.tsx:27:  const value = Number.parseInt(window.localStorage.getItem(REFERRAL_EXPORTS_USED_KEY) ?? "0", 10);
src\app\employment\page.tsx:36:  window.localStorage.setItem(REFERRAL_EXPORTS_USED_KEY, String(value));
src\lib\fm-user-scope.ts:24:  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
src\lib\fm-user-scope.ts:36:  return window.localStorage.getItem(AUTH_USER_ID_CACHE_KEY);
src\lib\fm-user-scope.ts:45:    window.localStorage.setItem(AUTH_USER_ID_CACHE_KEY, userId);
src\lib\fm-user-scope.ts:49:  window.localStorage.removeItem(AUTH_USER_ID_CACHE_KEY);
src\lib\fm-user-scope.ts:60:    const scoped = window.localStorage.getItem(getScopedStorageKey(userId, key));
src\lib\fm-user-scope.ts:66:  return window.localStorage.getItem(key);
src\lib\fm-user-scope.ts:77:    window.localStorage.setItem(getScopedStorageKey(userId, key), value);
src\lib\fm-user-scope.ts:81:  window.localStorage.setItem(key, value);
src\lib\fm-user-scope.ts:92:    window.localStorage.removeItem(getScopedStorageKey(userId, key));
src\lib\fm-user-scope.ts:96:  window.localStorage.removeItem(key);
src\lib\fm-user-scope.ts:104:  window.localStorage.removeItem(key);
src\lib\fm-user-scope.ts:115:    const draftValue = window.localStorage.getItem(key);
src\lib\fm-user-scope.ts:117:    const existingScopedValue = window.localStorage.getItem(scopedKey);
src\lib\fm-user-scope.ts:120:      window.localStorage.setItem(scopedKey, draftValue);
src\lib\fm-trackers-storage.ts:69:  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
src\lib\fmkb-referrals.ts:7:  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
src\lib\fmkb-referrals.ts:20:    window.localStorage.getItem(REFERRAL_KEY) ?? "[]",
src\lib\fmkb-referrals.ts:29:  window.localStorage.setItem(REFERRAL_KEY, JSON.stringify(referrals));
src\lib\fmkb-storage.ts:14:  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
src\lib\job-engine\proofLogger.ts:11:  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
src\lib\job-engine\storage.ts:17:  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
src\lib\coaches\sparky-actions.ts:163:  return typeof window === "undefined" ? null : window.localStorage;
src\lib\coaches\sparky-runtime.ts:43:  return typeof window === "undefined" ? null : window.localStorage;
~~~

## C) Route Drift: /dashboard vs /app/dashboard
### /dashboard references
~~~
src\app\app\page.tsx:4:  redirect("/app/dashboard");
src\app\app\dashboard\page.tsx:241:        router.replace("/signup?next=/app/dashboard");
src\app\app\dashboard\page.tsx:253:        router.replace("/signup?next=/app/dashboard");
src\app\app\checkin\page.tsx:221:              href="/app/dashboard"
src\app\app\coach\page.tsx:216:                href="/app/dashboard"
src\app\choose-your-lane\page.tsx:30:  const [nextPath, setNextPath] = useState("/app/dashboard");
src\app\choose-your-lane\page.tsx:45:    setNextPath(normalizeConsentNextPath(params.get("next"), "/app/dashboard"));
src\lib\fm-consent.ts:18:  "/dashboard",
src\lib\fm-consent.ts:64:  fallback = "/dashboard",
src\app\dashboard\page.tsx:4:import FMCountdownTrackers from "../../components/dashboard/FMCountdownTrackers";
src\app\dashboard\page.tsx:6:import FMContextSnapshotCard from "../../components/dashboard/FMContextSnapshotCard";
src\app\dashboard\page.tsx:7:import FMLifeMapCard from "../../components/dashboard/FMLifeMapCard";
src\app\dashboard\page.tsx:8:import FMNarrativeProofCard from "../../components/dashboard/FMNarrativeProofCard";
src\app\dashboard\page.tsx:9:import FMOpportunityFitCard from "../../components/dashboard/FMOpportunityFitCard";
src\app\dashboard\page.tsx:10:import FMPressureSnapshotCard from "../../components/dashboard/FMPressureSnapshotCard";
src\app\dashboard\page.tsx:11:import FMTodaysFocusCard from "../../components/dashboard/FMTodaysFocusCard";
src\app\dashboard\page.tsx:12:import FMToolsCard from "../../components/dashboard/FMToolsCard";
src\app\dashboard\page.tsx:13:import FMTopStatusStrip from "../../components/dashboard/FMTopStatusStrip";
src\app\dashboard\page.tsx:14:import FMIdentitySnapshotCard from "../../components/dashboard/proof/FMIdentitySnapshotCard";
src\app\dashboard\page.tsx:15:import FMNarrativeSummaryCard from "../../components/dashboard/proof/FMNarrativeSummaryCard";
src\app\dashboard\page.tsx:16:import FMProofTimeline from "../../components/dashboard/proof/FMProofTimeline";
src\app\dashboard\page.tsx:251:      return "/dashboard";
src\app\dashboard\page.tsx:259:      return "/dashboard";
src\app\login\page.tsx:23:  const [nextPath, setNextPath] = useState("/app/dashboard");
src\app\login\page.tsx:29:    setNextPath(normalizeConsentNextPath(params.get("next"), "/app/dashboard"));
src\app\tools\page.tsx:36:    href: "/dashboard",
src\app\api\stripe\success\route.ts:39:  return kind === "fm_plus" ? "/dashboard?success=false" : `/pricing?success=false&kind=${kind}`;
src\app\api\stripe\success\route.ts:108:    new URL(`/dashboard?success=true&kind=fm_plus&billing=${billingSyncState}`, appUrl),
src\lib\coaches\sparky-actions.ts:369:        route: "/dashboard",
src\lib\coaches\sparky-actions.ts:370:        text: "Sparky can point you back to /dashboard. Navigation is a UI request, not an autonomous action.",
src\app\onboarding\profile\page.tsx:195:      router.replace("/app/dashboard");
src\app\onboarding\profile\page.tsx:216:      router.push("/app/dashboard");
src\app\onboarding\profile\page.tsx:304:              href="/app/dashboard"
src\app\onboarding\page.tsx:26:            href="/dashboard"
src\components\record-context\RecordContextWorkspace.tsx:505:              href="/dashboard"
src\app\partners\setup\page.tsx:134:            onClick={() => router.push("/partners/dashboard")}
src\app\partners\recovery-relationships\page.tsx:138:            href="/partners/dashboard"
src\app\partners\page.tsx:29:              href="/partners/dashboard"
src\app\job-engine\layout.tsx:12:          <Link className="text-sm font-black uppercase tracking-[0.24em] text-[#8dffad]" href="/dashboard">
src\app\signup\page.tsx:20:  const [nextPath, setNextPath] = useState("/app/dashboard");
src\app\signup\page.tsx:30:    setNextPath(normalizeConsentNextPath(params.get("next"), "/app/dashboard"));
src\app\partners\love-languages\page.tsx:162:            href="/partners/dashboard"
src\app\partners\conflict-styles\page.tsx:138:            href="/partners/dashboard"
src\app\record-context\page.tsx:20:              href="/dashboard"
src\app\settings\consent\page.tsx:110:    router.replace("/consent?next=/dashboard");
src\lib\onboarding-client.ts:13:  return "/app/dashboard";
src\components\modules\MelonWorksModule.tsx:286:    router.push("/dashboard");
src\components\community\FMWallMessagingPage.tsx:175:            href="/dashboard"
src\components\community\FMWallMessagingPage.tsx:287:                href="/dashboard"
src\components\fm\FMHomeButton.tsx:11:    pathname === "/dashboard" ||
src\components\fm\FMHomeButton.tsx:24:      href="/dashboard"
src\components\fm\DeepIntakeFlow.tsx:783:          onGoToDashboard={() => router.push("/dashboard")}
src\components\fm\FMEntryPathCards.tsx:132:          actionHref: "/dashboard",
src\components\fm\FMProductShell.tsx:23:  { label: "Dashboard", href: "/dashboard" },
src\components\fm\FMProductShell.tsx:112:                pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
src\components\fm\FMTourPage.tsx:53:            href="/dashboard"
src\components\fm\FMSystemPage.tsx:248:              href="/dashboard"
src\components\hyperjobs\HyperJobsWorkspace.tsx:49:            href="/hyperjobs/dashboard"
src\components\hyperjobs\HyperJobsWorkspace.tsx:256:                        <Link className="font-semibold underline" href="/hyperjobs/dashboard">
src\components\hyperjobs\AccessGate.tsx:45:              href="/dashboard"
src\components\fm\StructuredIntakeFlow.tsx:1195:    router.push(`/dashboard?route=${inferenceResult.recommendedRoute}`);
~~~

### /app/dashboard references
~~~
src\app\login\page.tsx:23:  const [nextPath, setNextPath] = useState("/app/dashboard");
src\app\login\page.tsx:29:    setNextPath(normalizeConsentNextPath(params.get("next"), "/app/dashboard"));
src\lib\onboarding-client.ts:13:  return "/app/dashboard";
src\app\app\page.tsx:4:  redirect("/app/dashboard");
src\app\app\dashboard\page.tsx:241:        router.replace("/signup?next=/app/dashboard");
src\app\app\dashboard\page.tsx:253:        router.replace("/signup?next=/app/dashboard");
src\app\app\coach\page.tsx:216:                href="/app/dashboard"
src\app\app\checkin\page.tsx:221:              href="/app/dashboard"
src\app\choose-your-lane\page.tsx:30:  const [nextPath, setNextPath] = useState("/app/dashboard");
src\app\choose-your-lane\page.tsx:45:    setNextPath(normalizeConsentNextPath(params.get("next"), "/app/dashboard"));
src\app\signup\page.tsx:20:  const [nextPath, setNextPath] = useState("/app/dashboard");
src\app\signup\page.tsx:30:    setNextPath(normalizeConsentNextPath(params.get("next"), "/app/dashboard"));
src\app\onboarding\profile\page.tsx:195:      router.replace("/app/dashboard");
src\app\onboarding\profile\page.tsx:216:      router.push("/app/dashboard");
src\app\onboarding\profile\page.tsx:304:              href="/app/dashboard"
~~~

## D) Employment Module Drift + Legacy Manual Inputs
~~~
src/components/hyperjobs\HyperJobsWorkspace.tsx:51:            Open tracker
src/app/api/hyperjobs\tailor\route.ts:39:        { error: "jobDescription and resumeText are required." },
src/app/api/hyperjobs\score\route.ts:28:        { error: "jobDescription and resumeText are required." },
~~~

## E) New Live Hiring Build Added In This Pass
~~~
supabase/migrations\20260523143000_create_hyperjobs_live_job_events.sql:1:create table if not exists public.hyperjobs_search_events (
supabase/migrations\20260523143000_create_hyperjobs_live_job_events.sql:12:create table if not exists public.hyperjobs_job_actions (
supabase/migrations\20260523143000_create_hyperjobs_live_job_events.sql:25:create index if not exists hyperjobs_search_events_user_created_at_idx
supabase/migrations\20260523143000_create_hyperjobs_live_job_events.sql:26:  on public.hyperjobs_search_events (fm_user_id, created_at desc);
supabase/migrations\20260523143000_create_hyperjobs_live_job_events.sql:28:create index if not exists hyperjobs_job_actions_user_created_at_idx
supabase/migrations\20260523143000_create_hyperjobs_live_job_events.sql:29:  on public.hyperjobs_job_actions (fm_user_id, created_at desc);
supabase/migrations\20260523143000_create_hyperjobs_live_job_events.sql:31:create index if not exists hyperjobs_job_actions_source_external_idx
supabase/migrations\20260523143000_create_hyperjobs_live_job_events.sql:32:  on public.hyperjobs_job_actions (source, external_job_id);
supabase/migrations\20260523143000_create_hyperjobs_live_job_events.sql:34:alter table public.hyperjobs_search_events enable row level security;
supabase/migrations\20260523143000_create_hyperjobs_live_job_events.sql:35:alter table public.hyperjobs_job_actions enable row level security;
supabase/migrations\20260523143000_create_hyperjobs_live_job_events.sql:38:  on public.hyperjobs_search_events;
supabase/migrations\20260523143000_create_hyperjobs_live_job_events.sql:41:  on public.hyperjobs_search_events
supabase/migrations\20260523143000_create_hyperjobs_live_job_events.sql:47:  on public.hyperjobs_job_actions;
supabase/migrations\20260523143000_create_hyperjobs_live_job_events.sql:50:  on public.hyperjobs_job_actions
src\app\api\hyperjobs\live-jobs\route.ts:2:import { searchLiveJobs } from "../../../../lib/hyperjobs/live-jobs";
src\app\api\hyperjobs\live-jobs\route.ts:3:import type { LiveJobAction } from "../../../../lib/hyperjobs/live-jobs-types";
src\app\api\hyperjobs\live-jobs\route.ts:8:const SEARCH_EVENTS_TABLE = "hyperjobs_search_events";
src\app\api\hyperjobs\live-jobs\route.ts:9:const JOB_ACTIONS_TABLE = "hyperjobs_job_actions";
src\lib\hyperjobs\live-jobs.ts:1:import type { LiveJob, LiveJobsResponse } from "./live-jobs-types";
src\components\hyperjobs\HyperJobsWorkspace.tsx:13:import LiveJobFinder from "./LiveJobFinder";
src\components\hyperjobs\HyperJobsWorkspace.tsx:112:                    <LiveJobFinder
src\components\hyperjobs\LiveJobFinder.tsx:5:import type { LiveJob, LiveJobAction, LiveJobsResponse } from "../../lib/hyperjobs/live-jobs-types";
src\components\hyperjobs\LiveJobFinder.tsx:8:type LiveJobFinderProps = {
src\components\hyperjobs\LiveJobFinder.tsx:31:export default function LiveJobFinder({
src\components\hyperjobs\LiveJobFinder.tsx:34:}: LiveJobFinderProps) {
src\components\hyperjobs\LiveJobFinder.tsx:66:        `/api/hyperjobs/live-jobs?q=${encodeURIComponent(query)}&country=${encodeURIComponent(country)}&limit=${limit}&page=1`,
src\components\hyperjobs\LiveJobFinder.tsx:91:      await fetch("/api/hyperjobs/live-jobs", {
~~~

## F) Direct Implications (Should Exist / Needs Follow-Through)
- Because both /dashboard and /app/dashboard are active, we need one canonical dashboard route map and redirect policy.
- Because many state paths still use localStorage/sessionStorage while MVP writes use Supabase, we need a persistence unification sweep by module.
- Because visible "coming later" surfaces still ship, we need explicit feature flags or hide-by-role rules to prevent false availability.
- Because live hiring search now logs to hyperjobs_search_events and hyperjobs_job_actions, Supabase migration rollout must happen before production use.
