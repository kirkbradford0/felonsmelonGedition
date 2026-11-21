"use client";

import { useState } from "react";
import { FMMetaPill } from "./FMProductPrimitives";

type ToolType = "step-work" | "journal" | "checklist";

interface StepWorkItem {
  id: string;
  number: number;
  title: string;
  description: string;
  isCompleted: boolean;
  completedAt?: string;
  notes?: string;
}

interface JournalEntry {
  id: string;
  date: string;
  title: string;
  content: string;
  mood?: "clear" | "uncertain" | "struggling" | "rebuilding";
  tags: string[];
}

interface ChecklistItem {
  id: string;
  title: string;
  description: string;
  isCompleted: boolean;
  category: "daily" | "weekly" | "milestone";
  dueDate?: string;
}

interface FMRecoveryToolsProps {
  activeTab?: ToolType;
}

export default function FMRecoveryTools({ activeTab = "step-work" }: FMRecoveryToolsProps) {
  const [selectedTab, setSelectedTab] = useState<ToolType>(activeTab);
  const [stepWork, setStepWork] = useState<StepWorkItem[]>([
    {
      id: "step_1",
      number: 1,
      title: "Admit you have a problem",
      description: "Acknowledge the reality of your situation without blame or denial.",
      isCompleted: true,
      completedAt: "2025-11-15",
      notes: "This was harder than I thought. Talked to my sponsor.",
    },
    {
      id: "step_2",
      number: 2,
      title: "Believe in a power greater than yourself",
      description: "Open yourself to faith, community, or structure larger than your own will.",
      isCompleted: true,
      completedAt: "2025-12-01",
      notes: "Started seeing recovery as a system, not just willpower.",
    },
    {
      id: "step_3",
      number: 3,
      title: "Turn your will over",
      description: "Make a conscious decision to align with recovery principles.",
      isCompleted: false,
      notes: "Working through this with my sponsor now.",
    },
    {
      id: "step_4",
      number: 4,
      title: "Make a searching and fearless inventory",
      description: "Honestly assess your strengths, weaknesses, and patterns.",
      isCompleted: false,
    },
  ]);

  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>([
    {
      id: "entry_1",
      date: "2026-06-04",
      title: "Struggling with structure",
      content:
        "Woke up feeling overwhelmed about the job search. Three interviews lined up but I'm second-guessing myself. Spent the morning journaling and it helped clear my head. The Felon's Melon coaches reminded me to focus on what I can control.",
      mood: "struggling",
      tags: ["job-search", "anxiety", "coach-session"],
    },
    {
      id: "entry_2",
      date: "2026-06-02",
      title: "First week sober - victory",
      content:
        "Made it through the first week. The structure of the daily checklist is helping. Took the job application kit coach session and actually felt like I had a plan instead of just spinning.",
      mood: "rebuilding",
      tags: ["sobriety", "milestone", "structure"],
    },
    {
      id: "entry_3",
      date: "2026-05-30",
      title: "What recovery means to me",
      content:
        "Been thinking about why I'm doing this. Not for my parents, not for society. For me. For the person I could become. That shift in perspective makes the daily work feel less like punishment and more like building.",
      mood: "clear",
      tags: ["recovery", "values", "self"],
    },
  ]);

  const [checklists, setChecklists] = useState<ChecklistItem[]>([
    {
      id: "check_1",
      title: "Morning grounding",
      description: "5 min meditation, journal prompt, set one daily intention",
      isCompleted: true,
      category: "daily",
      dueDate: "2026-06-05",
    },
    {
      id: "check_2",
      title: "Check in with sponsor",
      description: "Text or call sponsor with daily check-in",
      isCompleted: false,
      category: "daily",
      dueDate: "2026-06-05",
    },
    {
      id: "check_3",
      title: "Update proof tracker",
      description: "Log any proof of progress (job apps, interviews, meetings)",
      isCompleted: false,
      category: "daily",
      dueDate: "2026-06-05",
    },
    {
      id: "check_4",
      title: "Weekly accountability call",
      description: "30-min call reviewing week, planning next week",
      isCompleted: false,
      category: "weekly",
      dueDate: "2026-06-08",
    },
    {
      id: "check_5",
      title: "30 days sober milestone",
      description: "Celebrate 30 days, write reflection, share with community",
      isCompleted: false,
      category: "milestone",
      dueDate: "2026-06-20",
    },
  ]);

  const completedSteps = stepWork.filter((s) => s.isCompleted).length;
  const completedJournal = journalEntries.length;
  const completedChecklist = checklists.filter((c) => c.isCompleted).length;

  const moodColor = (mood?: string) => {
    if (mood === "clear") return "green";
    if (mood === "uncertain") return "blue";
    if (mood === "struggling") return "red";
    if (mood === "rebuilding") return "yellow";
    return "neutral";
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-black text-white">Recovery Tools</h1>
        <p className="mt-2 text-base leading-7 text-slate-400">
          Step work, journaling, and daily checklists. These are your private lanes for internal
          work, accountability, and tracking progress that may never be public.
        </p>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-[var(--fm-border)] bg-[var(--fm-surface)] p-4">
          <p className="text-xs font-semibold uppercase text-slate-500">Step Work</p>
          <p className="mt-2 text-2xl font-black text-white">
            {completedSteps}/{stepWork.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">completed</p>
        </div>
        <div className="rounded-lg border border-[var(--fm-border)] bg-[var(--fm-surface)] p-4">
          <p className="text-xs font-semibold uppercase text-slate-500">Journal Entries</p>
          <p className="mt-2 text-2xl font-black text-white">{completedJournal}</p>
          <p className="mt-1 text-xs text-slate-500">written</p>
        </div>
        <div className="rounded-lg border border-[var(--fm-border)] bg-[var(--fm-surface)] p-4">
          <p className="text-xs font-semibold uppercase text-slate-500">Daily Checklist</p>
          <p className="mt-2 text-2xl font-black text-white">
            {completedChecklist}/{checklists.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">done</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-[var(--fm-border)]">
        <button
          onClick={() => setSelectedTab("step-work")}
          className={`px-4 py-3 text-sm font-semibold transition ${
            selectedTab === "step-work"
              ? "border-b-2 border-[var(--fm-melon)] text-white"
              : "text-slate-400 hover:text-slate-300"
          }`}
        >
          Step Work
        </button>
        <button
          onClick={() => setSelectedTab("journal")}
          className={`px-4 py-3 text-sm font-semibold transition ${
            selectedTab === "journal"
              ? "border-b-2 border-[var(--fm-melon)] text-white"
              : "text-slate-400 hover:text-slate-300"
          }`}
        >
          Journal
        </button>
        <button
          onClick={() => setSelectedTab("checklist")}
          className={`px-4 py-3 text-sm font-semibold transition ${
            selectedTab === "checklist"
              ? "border-b-2 border-[var(--fm-melon)] text-white"
              : "text-slate-400 hover:text-slate-300"
          }`}
        >
          Daily Checklist
        </button>
      </div>

      {/* Step Work Tab */}
      {selectedTab === "step-work" && (
        <div className="space-y-4">
          {stepWork.map((step) => (
            <div
              key={step.id}
              className="rounded-lg border border-[var(--fm-border)] bg-[var(--fm-surface)] p-5"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <div
                      className={`grid h-8 w-8 place-items-center rounded-lg border-2 text-sm font-black ${
                        step.isCompleted
                          ? "border-[var(--fm-melon)] bg-[var(--fm-melon-dim)] text-[var(--fm-melon)]"
                          : "border-[var(--fm-border)] text-slate-500"
                      }`}
                    >
                      {step.isCompleted ? "✓" : step.number}
                    </div>
                    <div>
                      <h3 className="font-black text-white">{step.title}</h3>
                      <p className="mt-1 text-sm text-slate-400">{step.description}</p>
                    </div>
                  </div>

                  {step.notes && (
                    <div className="mt-4 rounded-lg border-l-2 border-[var(--fm-border)] bg-black/30 p-3 text-sm text-slate-400">
                      <p className="font-semibold text-slate-300">Your notes:</p>
                      <p className="mt-1">{step.notes}</p>
                    </div>
                  )}

                  {step.completedAt && (
                    <p className="mt-3 text-xs text-slate-500">
                      Completed on {new Date(step.completedAt).toLocaleDateString()}
                    </p>
                  )}
                </div>
                <button
                  onClick={() => {
                    const updated = stepWork.map((s) =>
                      s.id === step.id ? { ...s, isCompleted: !s.isCompleted } : s
                    );
                    setStepWork(updated);
                  }}
                  className="ml-4 rounded-lg border border-[var(--fm-border)] px-4 py-2 text-sm font-semibold text-white transition hover:border-[var(--fm-melon)] hover:bg-[var(--fm-melon-dim)]"
                >
                  {step.isCompleted ? "Undo" : "Mark Done"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Journal Tab */}
      {selectedTab === "journal" && (
        <div className="space-y-4">
          <button className="rounded-lg border border-[var(--fm-melon)] bg-[var(--fm-melon-dim)] px-4 py-3 text-sm font-semibold text-[var(--fm-melon)] transition hover:bg-[rgba(0,255,65,0.2)]">
            + New Journal Entry
          </button>

          {journalEntries.map((entry) => (
            <div
              key={entry.id}
              className="rounded-lg border border-[var(--fm-border)] bg-[var(--fm-surface)] p-5"
            >
              <div className="mb-3 flex items-start justify-between">
                <div>
                  <h3 className="font-black text-white">{entry.title}</h3>
                  <p className="mt-1 text-sm text-slate-500">{new Date(entry.date).toLocaleDateString()}</p>
                </div>
                {entry.mood && <FMMetaPill tone={moodColor(entry.mood)}>{entry.mood}</FMMetaPill>}
              </div>

              <p className="leading-6 text-slate-400">{entry.content}</p>

              {entry.tags.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {entry.tags.map((tag) => (
                    <FMMetaPill key={tag} tone="neutral">
                      #{tag}
                    </FMMetaPill>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Checklist Tab */}
      {selectedTab === "checklist" && (
        <div className="space-y-6">
          {/* Daily Section */}
          <div>
            <h2 className="mb-4 text-lg font-black text-white">Daily</h2>
            <div className="space-y-3">
              {checklists
                .filter((c) => c.category === "daily")
                .map((check) => (
                  <button
                    key={check.id}
                    onClick={() => {
                      const updated = checklists.map((c) =>
                        c.id === check.id ? { ...c, isCompleted: !c.isCompleted } : c
                      );
                      setChecklists(updated);
                    }}
                    className={`w-full rounded-lg border p-4 text-left transition ${
                      check.isCompleted
                        ? "border-[var(--fm-melon)] bg-[var(--fm-melon-dim)]"
                        : "border-[var(--fm-border)] bg-[var(--fm-surface)] hover:border-[var(--fm-border-strong)]"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`mt-1 h-6 w-6 rounded-lg border-2 ${
                          check.isCompleted
                            ? "border-[var(--fm-melon)] bg-[var(--fm-melon-dim)]"
                            : "border-[var(--fm-border)]"
                        }`}
                      />
                      <div>
                        <h3 className={`font-black ${check.isCompleted ? "line-through text-slate-400" : "text-white"}`}>
                          {check.title}
                        </h3>
                        <p className="mt-1 text-sm text-slate-500">{check.description}</p>
                      </div>
                    </div>
                  </button>
                ))}
            </div>
          </div>

          {/* Weekly Section */}
          <div>
            <h2 className="mb-4 text-lg font-black text-white">Weekly</h2>
            <div className="space-y-3">
              {checklists
                .filter((c) => c.category === "weekly")
                .map((check) => (
                  <button
                    key={check.id}
                    onClick={() => {
                      const updated = checklists.map((c) =>
                        c.id === check.id ? { ...c, isCompleted: !c.isCompleted } : c
                      );
                      setChecklists(updated);
                    }}
                    className={`w-full rounded-lg border p-4 text-left transition ${
                      check.isCompleted
                        ? "border-[var(--fm-melon)] bg-[var(--fm-melon-dim)]"
                        : "border-[var(--fm-border)] bg-[var(--fm-surface)] hover:border-[var(--fm-border-strong)]"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`mt-1 h-6 w-6 rounded-lg border-2 ${
                          check.isCompleted
                            ? "border-[var(--fm-melon)] bg-[var(--fm-melon-dim)]"
                            : "border-[var(--fm-border)]"
                        }`}
                      />
                      <div>
                        <h3 className={`font-black ${check.isCompleted ? "line-through text-slate-400" : "text-white"}`}>
                          {check.title}
                        </h3>
                        <p className="mt-1 text-sm text-slate-500">{check.description}</p>
                        {check.dueDate && (
                          <p className="mt-2 text-xs text-slate-500">Due {new Date(check.dueDate).toLocaleDateString()}</p>
                        )}
                      </div>
                    </div>
                  </button>
                ))}
            </div>
          </div>

          {/* Milestones Section */}
          <div>
            <h2 className="mb-4 text-lg font-black text-white">Milestones</h2>
            <div className="space-y-3">
              {checklists
                .filter((c) => c.category === "milestone")
                .map((check) => (
                  <button
                    key={check.id}
                    onClick={() => {
                      const updated = checklists.map((c) =>
                        c.id === check.id ? { ...c, isCompleted: !c.isCompleted } : c
                      );
                      setChecklists(updated);
                    }}
                    className={`w-full rounded-lg border p-4 text-left transition ${
                      check.isCompleted
                        ? "border-gold bg-[rgba(201,168,76,0.15)]"
                        : "border-[var(--fm-border)] bg-[var(--fm-surface)] hover:border-[var(--fm-border-strong)]"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`mt-1 h-6 w-6 rounded-lg border-2 ${
                          check.isCompleted
                            ? "border-gold bg-[rgba(201,168,76,0.25)]"
                            : "border-[var(--fm-border)]"
                        }`}
                      />
                      <div>
                        <h3 className={`font-black ${check.isCompleted ? "line-through text-slate-400" : "text-white"}`}>
                          {check.title}
                        </h3>
                        <p className="mt-1 text-sm text-slate-500">{check.description}</p>
                        {check.dueDate && (
                          <p className="mt-2 text-xs text-slate-500">Target {new Date(check.dueDate).toLocaleDateString()}</p>
                        )}
                      </div>
                    </div>
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
