"use client";

import type { ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";
import {
  DEFAULT_SUPPORT_DASHBOARD_SNAPSHOT,
  SHARED_DOMAIN_LABELS,
  SUPPORT_ROLE_LABELS,
  filterItemsByConsent,
  getSupporterAccessByToken,
} from "../../lib/support-circle/support-circle-state";
import type {
  ConsentGrant,
  SharedDomain,
  SupportContact,
  SupportDashboardItem,
  SupportDashboardSnapshot,
  SupportGoal,
  SupporterAccessResult,
} from "../../lib/support-circle/support-circle-types";

type SupporterDashboardProps = {
  contact?: SupportContact;
  grant?: ConsentGrant;
  snapshot?: SupportDashboardSnapshot;
  token?: string;
  mode?: "management" | "supporter";
};

function ConsentPill({ domain }: { domain: SharedDomain }) {
  return (
    <span className="rounded-md border border-white/10 bg-white/[0.03] px-2.5 py-1 text-xs font-semibold text-slate-300">
      {SHARED_DOMAIN_LABELS[domain]}
    </span>
  );
}

function EmptyAccessGate({ reason }: { reason: "loading" | "missing" | "revoked" }) {
  const copy =
    reason === "loading"
      ? {
          title: "Checking access",
          body: "FM is checking whether this support view is available.",
        }
      : reason === "revoked"
        ? {
            title: "Access has been revoked",
            body: "This Support Circle view is no longer available. The user controls access and can turn it off at any time.",
          }
        : {
            title: "Support view not available",
            body: "This link is missing, expired, or was opened in a browser that does not have this local support view.",
          };

  return (
    <main className="min-h-screen bg-[#050505] px-4 py-10 text-white sm:px-6">
      <section className="mx-auto max-w-2xl rounded-lg border border-white/10 bg-[#0b0d10] p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#e8c96d]">
          Support Circle
        </p>
        <h1 className="mt-3 text-3xl font-black">{copy.title}</h1>
        <p className="mt-3 text-sm leading-7 text-slate-400">{copy.body}</p>
      </section>
    </main>
  );
}

function ItemCard({ item }: { item: SupportDashboardItem }) {
  return (
    <li className="rounded-lg border border-white/10 bg-black/25 p-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="font-bold text-white">{item.title}</p>
          <p className="mt-1 text-sm leading-6 text-slate-400">{item.body}</p>
        </div>
        <span className="rounded-md border border-[#00ff41]/20 bg-[#00ff41]/10 px-2.5 py-1 text-xs font-semibold text-[#e8c96d]">
          {item.occurredAt}
        </span>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {item.domains.map((domain) => (
          <ConsentPill domain={domain} key={domain} />
        ))}
      </div>
    </li>
  );
}

function GoalCard({ goal }: { goal: SupportGoal }) {
  return (
    <li className="rounded-lg border border-white/10 bg-black/25 p-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="font-bold text-white">{goal.title}</p>
          <p className="mt-1 text-sm leading-6 text-slate-400">{goal.body}</p>
        </div>
        <span className="rounded-md border border-white/10 bg-white/[0.03] px-2.5 py-1 text-xs font-semibold text-slate-300">
          {goal.status.replace("_", " ")}
        </span>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {goal.domains.map((domain) => (
          <ConsentPill domain={domain} key={domain} />
        ))}
      </div>
    </li>
  );
}

function DashboardSection({
  title,
  body,
  children,
}: {
  title: string;
  body: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-lg border border-white/10 bg-[#0b0d10] p-5">
      <h2 className="text-lg font-black text-white">{title}</h2>
      <p className="mt-1 text-sm leading-6 text-slate-400">{body}</p>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export default function SupporterDashboard({
  contact,
  grant,
  snapshot = DEFAULT_SUPPORT_DASHBOARD_SNAPSHOT,
  token,
  mode = "management",
}: SupporterDashboardProps) {
  const [tokenResult, setTokenResult] = useState<SupporterAccessResult>({
    ok: false,
    reason: token ? "loading" : "missing",
  });

  useEffect(() => {
    if (!token) {
      return;
    }

    setTokenResult(getSupporterAccessByToken(token));
  }, [token]);

  const resolved = useMemo(() => {
    if (token) {
      return tokenResult;
    }

    if (!contact || !grant) {
      return { ok: false, reason: "missing" } satisfies SupporterAccessResult;
    }

    return {
      ok: true,
      contact,
      grant,
      snapshot,
    } satisfies SupporterAccessResult;
  }, [contact, grant, snapshot, token, tokenResult]);

  if (!resolved.ok) {
    if (mode === "supporter" || token) {
      return <EmptyAccessGate reason={resolved.reason} />;
    }

    return (
      <section className="rounded-lg border border-white/10 bg-[#0b0d10] p-5">
        <h2 className="text-lg font-black text-white">Read-only supporter dashboard</h2>
        <p className="mt-2 text-sm leading-6 text-slate-400">
          Invite someone and confirm access to preview the support view.
        </p>
      </section>
    );
  }

  const activeSnapshot = resolved.snapshot;
  const activeGrant = resolved.grant;
  const visibleCriticals = activeGrant.canSeeCriticals
    ? filterItemsByConsent(activeSnapshot.criticals, activeGrant)
    : [];
  const visibleProof = activeGrant.canSeeProofFeed
    ? filterItemsByConsent(activeSnapshot.proofFeed, activeGrant)
    : [];
  const visibleGoals = activeGrant.canSeeGoals
    ? filterItemsByConsent(activeSnapshot.goals, activeGrant)
    : [];
  const visibleDrift = activeGrant.canSeeDriftSignals
    ? filterItemsByConsent(activeSnapshot.driftSignals, activeGrant)
    : [];
  const visibleMessages = activeGrant.canSeeMessages
    ? filterItemsByConsent(activeSnapshot.communicationHelp, activeGrant)
    : [];
  const hasVisibleSections =
    activeGrant.canReceiveWeeklySummary ||
    visibleCriticals.length > 0 ||
    visibleProof.length > 0 ||
    visibleGoals.length > 0 ||
    visibleDrift.length > 0 ||
    visibleMessages.length > 0;

  const content = (
    <div className="space-y-5">
      <section className="rounded-lg border border-[#00ff41]/20 bg-[#00ff41]/10 p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#e8c96d]">
          Support Circle
        </p>
        <h1 className="mt-3 text-2xl font-black text-white sm:text-3xl">
          This is {activeSnapshot.summary.userName}&apos;s progress view.
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-7 text-[#fed7aa]">
          It shows effort and movement, not judgment. The user chose what is
          shared here and can revoke access at any time.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <span className="rounded-md border border-[#00ff41]/25 bg-black/20 px-2.5 py-1 text-xs font-semibold text-[#e8c96d]">
            {SUPPORT_ROLE_LABELS[resolved.contact.role]}
          </span>
          {activeGrant.domains.map((domain) => (
            <ConsentPill domain={domain} key={domain} />
          ))}
        </div>
      </section>

      {activeGrant.canReceiveWeeklySummary ? (
        <DashboardSection
          body="Energy, stability, and the current focus for this week."
          title="Weekly Status"
        >
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[
              ["Energy", activeSnapshot.summary.energyState],
              ["Stability", activeSnapshot.summary.status.replaceAll("_", " ")],
              ["Current focus", activeSnapshot.summary.currentFocus],
              [
                "Movement",
                `${visibleProof.length} completed actions, ${activeSnapshot.summary.restartCount} re-engagement`,
              ],
            ].map(([label, value]) => (
              <div className="rounded-lg border border-white/10 bg-black/25 p-4" key={label}>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                  {label}
                </p>
                <p className="mt-2 text-sm font-bold leading-6 text-white">{value}</p>
              </div>
            ))}
          </div>
        </DashboardSection>
      ) : null}

      {visibleCriticals.length > 0 ? (
        <DashboardSection body="What matters this week." title="Criticals">
          <ul className="space-y-3">
            {visibleCriticals.map((item) => (
              <ItemCard item={item} key={item.id} />
            ))}
          </ul>
        </DashboardSection>
      ) : null}

      {visibleProof.length > 0 ? (
        <DashboardSection
          body="Completed actions from the last 7 days."
          title="Proof Feed"
        >
          <ul className="space-y-3">
            {visibleProof.map((item) => (
              <ItemCard item={item} key={item.id} />
            ))}
          </ul>
        </DashboardSection>
      ) : null}

      {visibleGoals.length > 0 ? (
        <DashboardSection body="Active and completed goal movement." title="Goals">
          <ul className="space-y-3">
            {visibleGoals.map((goal) => (
              <GoalCard goal={goal} key={goal.id} />
            ))}
          </ul>
        </DashboardSection>
      ) : null}

      {visibleDrift.length > 0 ? (
        <DashboardSection
          body="Missed loops and re-engagement cues framed as support signals."
          title="Drift / Restart"
        >
          <ul className="space-y-3">
            {visibleDrift.map((item) => (
              <ItemCard item={item} key={item.id} />
            ))}
          </ul>
        </DashboardSection>
      ) : null}

      {visibleMessages.length > 0 ? (
        <DashboardSection
          body="Communication help generated by FM. Private drafts stay private."
          title="Communication Messages"
        >
          <ul className="space-y-3">
            {visibleMessages.map((item) => (
              <ItemCard item={item} key={item.id} />
            ))}
          </ul>
        </DashboardSection>
      ) : null}

      {!hasVisibleSections ? (
        <section className="rounded-lg border border-white/10 bg-[#0b0d10] p-5">
          <h2 className="text-lg font-black text-white">No shared sections yet</h2>
          <p className="mt-2 text-sm leading-6 text-slate-400">
            Access exists, but no visible sections match the current consent settings.
          </p>
        </section>
      ) : null}
    </div>
  );

  if (mode === "supporter" || token) {
    return (
      <main className="min-h-screen bg-[#050505] px-4 py-8 text-white sm:px-6">
        <div className="mx-auto max-w-5xl">{content}</div>
      </main>
    );
  }

  return content;
}
