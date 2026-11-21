"use client";

import Link from "next/link";
import { FMMetaPill } from "./FMProductPrimitives";

interface ActivityItem {
  id: string;
  type: "job" | "journal" | "proof" | "milestone" | "checklist";
  title: string;
  description?: string;
  timestamp: string;
  actionUrl?: string;
}

interface DashboardStats {
  fmScore: number;
  jobsApplied: number;
  proofRecords: number;
  daysSober?: number;
}

export default function FMDashboardHub() {
  const stats: DashboardStats = {
    fmScore: 72,
    jobsApplied: 3,
    proofRecords: 6,
    daysSober: 187,
  };

  const recentActivity: ActivityItem[] = [
    {
      id: "act_1",
      type: "job",
      title: "Applied to Operations Manager",
      description: "XYZ Distribution — Chicago, IL",
      timestamp: "2 hours ago",
      actionUrl: "/job-board",
    },
    {
      id: "act_2",
      type: "journal",
      title: "Journaled about interview prep",
      description: "Feeling confident about upcoming interviews",
      timestamp: "1 day ago",
      actionUrl: "/tools",
    },
    {
      id: "act_3",
      type: "proof",
      title: "Uploaded employment verification",
      description: "XYZ Distribution acceptance letter",
      timestamp: "2 days ago",
      actionUrl: "/proof",
    },
    {
      id: "act_4",
      type: "milestone",
      title: "6-month sobriety milestone achieved",
      description: "You've been rebuilding for 6 months",
      timestamp: "3 days ago",
      actionUrl: "/tools",
    },
  ];

  const upcomingActions = [
    {
      id: "up_1",
      title: "Update housing proof packet",
      dueDate: "2026-06-08",
      priority: "high" as const,
      action: "Review & export",
    },
    {
      id: "up_2",
      title: "Follow up with employer",
      dueDate: "2026-06-10",
      priority: "medium" as const,
      action: "Check in",
    },
    {
      id: "up_3",
      title: "Weekly accountability call",
      dueDate: "2026-06-07",
      priority: "high" as const,
      action: "Schedule",
    },
    {
      id: "up_4",
      title: "Journal reflection — week in review",
      dueDate: "2026-06-06",
      priority: "medium" as const,
      action: "Write",
    },
  ];

  const activityColor = (type: string) => {
    if (type === "job") return "blue";
    if (type === "journal") return "violet";
    if (type === "proof") return "green";
    if (type === "milestone") return "yellow";
    if (type === "checklist") return "melon";
    return "neutral";
  };

  const priorityColor = (priority: string) => {
    if (priority === "high") return "red";
    if (priority === "medium") return "yellow";
    return "neutral";
  };

  return (
    <div className="space-y-8">
      {/* Welcome Header */}
      <div>
        <h1 className="text-3xl font-black text-white">Dashboard</h1>
        <p className="mt-2 text-base leading-7 text-slate-400">
          Your recovery operating system. Track proof, opportunities, internal work, and progress
          all in one place.
        </p>
      </div>

      {/* Key Stats */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-lg border border-[var(--fm-border)] bg-[var(--fm-surface)] p-5">
          <p className="text-xs font-semibold uppercase text-slate-500">FM Score</p>
          <div className="mt-3 flex items-baseline gap-2">
            <p className="text-3xl font-black text-[var(--fm-melon)]">{stats.fmScore}</p>
            <p className="text-xs text-slate-500">/100</p>
          </div>
          <p className="mt-2 text-xs text-slate-500">Profile completeness & proof strength</p>
        </div>

        <div className="rounded-lg border border-[var(--fm-border)] bg-[var(--fm-surface)] p-5">
          <p className="text-xs font-semibold uppercase text-slate-500">Applications</p>
          <div className="mt-3 flex items-baseline gap-2">
            <p className="text-3xl font-black text-white">{stats.jobsApplied}</p>
            <p className="text-xs text-slate-500">active</p>
          </div>
          <Link href="/job-board" className="mt-2 inline-flex text-xs font-semibold text-[var(--fm-melon)] hover:underline">
            View board →
          </Link>
        </div>

        <div className="rounded-lg border border-[var(--fm-border)] bg-[var(--fm-surface)] p-5">
          <p className="text-xs font-semibold uppercase text-slate-500">Proof Records</p>
          <div className="mt-3 flex items-baseline gap-2">
            <p className="text-3xl font-black text-white">{stats.proofRecords}</p>
            <p className="text-xs text-slate-500">verified</p>
          </div>
          <Link href="/proof" className="mt-2 inline-flex text-xs font-semibold text-[var(--fm-melon)] hover:underline">
            View proof →
          </Link>
        </div>

        {stats.daysSober && (
          <div className="rounded-lg border border-[var(--fm-border)] bg-[var(--fm-surface)] p-5">
            <p className="text-xs font-semibold uppercase text-slate-500">Days Sober</p>
            <div className="mt-3 flex items-baseline gap-2">
              <p className="text-3xl font-black text-white">{stats.daysSober}</p>
            </div>
            <p className="mt-2 text-xs text-slate-500">Continuous rebuild</p>
          </div>
        )}
      </div>

      {/* Main Content Grid */}
      <div className="grid gap-8 xl:grid-cols-3">
        {/* Recent Activity */}
        <div className="xl:col-span-2 space-y-4">
          <div>
            <h2 className="mb-4 text-lg font-black text-white">Recent Activity</h2>
            <div className="space-y-3">
              {recentActivity.map((item) => (
                <Link
                  key={item.id}
                  href={item.actionUrl || "#"}
                  className="block rounded-lg border border-[var(--fm-border)] bg-[var(--fm-surface)] p-4 transition hover:border-[var(--fm-border-strong)] hover:bg-[var(--fm-surface-raised)]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <FMMetaPill tone={activityColor(item.type)}>{item.type}</FMMetaPill>
                        <p className="text-xs text-slate-500">{item.timestamp}</p>
                      </div>
                      <h3 className="mt-2 font-black text-white">{item.title}</h3>
                      {item.description && (
                        <p className="mt-1 text-sm text-slate-400">{item.description}</p>
                      )}
                    </div>
                    <div className="text-slate-500">→</div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Upcoming Actions */}
        <div className="space-y-4">
          <h2 className="text-lg font-black text-white">Up Next</h2>
          <div className="space-y-3">
            {upcomingActions.map((item) => (
              <div
                key={item.id}
                className="rounded-lg border border-[var(--fm-border)] bg-[var(--fm-surface)] p-4"
              >
                <div className="mb-2 flex items-start justify-between">
                  <h3 className="font-semibold text-white">{item.title}</h3>
                  <FMMetaPill tone={priorityColor(item.priority)}>{item.priority}</FMMetaPill>
                </div>
                <p className="mb-3 text-xs text-slate-500">
                  Due {new Date(item.dueDate).toLocaleDateString()}
                </p>
                <button className="w-full rounded-lg border border-[var(--fm-border)] px-3 py-2 text-xs font-semibold text-white transition hover:border-[var(--fm-melon)] hover:bg-[var(--fm-melon-dim)]">
                  {item.action}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Module Shortcuts */}
      <div>
        <h2 className="mb-4 text-lg font-black text-white">Tools & Modules</h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Link
            href="/coaches/network"
            className="rounded-lg border border-[var(--fm-border)] bg-[var(--fm-surface)] p-5 transition hover:border-[var(--fm-border-accent)] hover:bg-[var(--fm-surface-raised)]"
          >
            <p className="text-2xl mb-2">👥</p>
            <h3 className="font-black text-white">Coach Network</h3>
            <p className="mt-1 text-xs text-slate-500">18 coaches, MBTI personalities, harmony & clashes</p>
          </Link>

          <Link
            href="/job-board"
            className="rounded-lg border border-[var(--fm-border)] bg-[var(--fm-surface)] p-5 transition hover:border-[var(--fm-border-accent)] hover:bg-[var(--fm-surface-raised)]"
          >
            <p className="text-2xl mb-2">💼</p>
            <h3 className="font-black text-white">Job Board</h3>
            <p className="mt-1 text-xs text-slate-500">Browse, filter, track applications</p>
          </Link>

          <Link
            href="/tools"
            className="rounded-lg border border-[var(--fm-border)] bg-[var(--fm-surface)] p-5 transition hover:border-[var(--fm-border-accent)] hover:bg-[var(--fm-surface-raised)]"
          >
            <p className="text-2xl mb-2">🔧</p>
            <h3 className="font-black text-white">Recovery Tools</h3>
            <p className="mt-1 text-xs text-slate-500">Step work, journaling, checklists</p>
          </Link>

          <Link
            href="/proof"
            className="rounded-lg border border-[var(--fm-border)] bg-[var(--fm-surface)] p-5 transition hover:border-[var(--fm-border-accent)] hover:bg-[var(--fm-surface-raised)]"
          >
            <p className="text-2xl mb-2">✓</p>
            <h3 className="font-black text-white">Proof Dashboard</h3>
            <p className="mt-1 text-xs text-slate-500">Verification records & packets</p>
          </Link>
        </div>
      </div>

      {/* CTA Section */}
      <div className="rounded-lg border border-[var(--fm-border)] bg-[var(--fm-surface)] p-8 text-center">
        <h2 className="text-2xl font-black text-white">Keep Building Proof</h2>
        <p className="mt-2 text-slate-400">
          Each action tracked. Each step visible. Each record exportable.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/job-board"
            className="rounded-lg border border-[var(--fm-border)] px-6 py-3 font-semibold text-white transition hover:border-[var(--fm-melon)] hover:bg-[var(--fm-melon-dim)]"
          >
            Find next opportunity
          </Link>
          <Link
            href="/tools"
            className="rounded-lg border border-[var(--fm-border)] px-6 py-3 font-semibold text-white transition hover:border-[var(--fm-border-strong)]"
          >
            Update your tools
          </Link>
        </div>
      </div>
    </div>
  );
}
