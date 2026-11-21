"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import FMTokenizationWorkbench from "./FMTokenizationWorkbench";
import {
  BEHAVIORAL_PROOF_SIGNALS,
  BUDGET_CATEGORIES,
  GOAL_TEMPLATES,
  HOMEPAGE_MODULE_HIGHLIGHTS,
  LESSON_CARDS,
  RESOURCE_CATEGORY_LABELS,
  STATE_RESOURCE_BUNDLES,
  type BudgetCategory,
  type GoalTemplate,
  type StateResourceCategory,
} from "./fm-home-demo-data";

type DailyCheckInState = {
  mood: string;
  status: string;
  stress: number;
  recoveryStatus: string;
  todaysGoal: string;
  journal: string;
  winToday: string;
  needsAttention: string;
};

type CoachMessage = {
  id: string;
  role: "coach" | "user";
  text: string;
};

const moodOptions = ["Steady", "Focused", "Stressed", "Low energy", "Optimistic"];
const statusOptions = ["Getting through it", "Holding routine", "Building momentum", "Resetting today"];
const recoveryOptions = ["On track today", "Had urges, stayed aligned", "Setback today, getting back up"];
const triggerOptions = ["Authority conflict", "Financial pressure", "Isolation", "Overwhelm", "Relationship tension"];

function formatMoney(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

function clampPercent(value: number) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function getCurrentStreak(week: number[]) {
  let streak = 0;
  for (let index = week.length - 1; index >= 0; index -= 1) {
    if (week[index] === 1) {
      streak += 1;
      continue;
    }
    break;
  }
  return streak;
}

function nextId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function coachReply(input: string) {
  const normalized = input.toLowerCase();

  if (normalized.includes("budget") || normalized.includes("bill") || normalized.includes("money")) {
    return "Start with one money move: list the next 7 days of bills, then identify one cost to reduce. We can map a survival-safe weekly plan in 3 steps.";
  }

  if (normalized.includes("overwhelmed") || normalized.includes("panic") || normalized.includes("stress")) {
    return "Pause with a 60-second reset, then choose one task under 15 minutes. Stability is built by smaller repeatable moves, not perfect days.";
  }

  if (normalized.includes("job") || normalized.includes("work") || normalized.includes("interview")) {
    return "Let us break this into proof-ready steps: 1 application, 1 follow-up, 1 prep block. I can draft a same-day action plan with timelines.";
  }

  if (normalized.includes("setback") || normalized.includes("slip")) {
    return "Setbacks count as data, not disqualification. Name what happened, what triggered it, and the next stabilizing action for tonight and tomorrow morning.";
  }

  return "Good move asking for structure. Pick one lane right now: check-in, budget, goals, or recovery support. I will help you make it specific and doable.";
}

function ProgressRing({ label, value }: { label: string; value: number }) {
  const safeValue = clampPercent(value);

  return (
    <div className="grid place-items-center gap-2">
      <div
        className="grid h-24 w-24 place-items-center rounded-full"
        style={{
          background: `conic-gradient(#16a34a ${safeValue * 3.6}deg, rgba(148, 163, 184, 0.2) 0deg)`,
        }}
      >
        <div className="grid h-16 w-16 place-items-center rounded-full bg-white text-sm font-bold text-slate-900">
          {safeValue}%
        </div>
      </div>
      <p className="text-center text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">{label}</p>
    </div>
  );
}

function SectionTag({ text }: { text: string }) {
  return (
    <p className="text-xs font-semibold uppercase tracking-[0.22em] text-emerald-600">
      {text}
    </p>
  );
}

function ModuleShell({
  id,
  title,
  description,
  children,
}: {
  id?: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <article
      className="rounded-3xl border border-slate-200 bg-white p-5 shadow-[0_14px_40px_rgba(15,23,42,0.06)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_22px_48px_rgba(15,23,42,0.1)]"
      id={id}
    >
      <h3 className="text-xl font-bold text-slate-900">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
      <div className="mt-5">{children}</div>
    </article>
  );
}

export default function FMRebuildOSHomepage() {
  const [dailyCheckIn, setDailyCheckIn] = useState<DailyCheckInState>({
    mood: "Steady",
    status: "Holding routine",
    stress: 5,
    recoveryStatus: "On track today",
    todaysGoal: "Make two job follow-ups before 4pm",
    journal: "",
    winToday: "",
    needsAttention: "",
  });
  const [weeklyConsistency, setWeeklyConsistency] = useState<number[]>([1, 1, 0, 1, 1, 1, 1]);
  const [checkInSavedAt, setCheckInSavedAt] = useState<string | null>(null);

  const [budgetCategories, setBudgetCategories] = useState<BudgetCategory[]>(BUDGET_CATEGORIES);
  const [income, setIncome] = useState(690);
  const [fixedBills, setFixedBills] = useState(338);
  const [savingsGoal, setSavingsGoal] = useState(500);
  const [emergencyFund, setEmergencyFund] = useState(235);

  const [selectedTrigger, setSelectedTrigger] = useState(triggerOptions[0]);
  const [thoughtPattern, setThoughtPattern] = useState("");
  const [reframedResponse, setReframedResponse] = useState("");
  const [pausePrompt, setPausePrompt] = useState("");
  const [completedImpulseReset, setCompletedImpulseReset] = useState(false);

  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState<CoachMessage[]>([
    {
      id: "intro",
      role: "coach",
      text: "I am Sparky. We can build a practical plan for today and convert it into proof you control.",
    },
  ]);

  const [selectedState, setSelectedState] = useState("CO");
  const [goals, setGoals] = useState<GoalTemplate[]>(GOAL_TEMPLATES);

  const [showCrisisPanel, setShowCrisisPanel] = useState(false);
  const [breathingSeconds, setBreathingSeconds] = useState(60);
  const [breathingActive, setBreathingActive] = useState(false);

  useEffect(() => {
    if (!breathingActive) {
      return;
    }

    const timer = window.setInterval(() => {
      setBreathingSeconds((value) => {
        if (value <= 1) {
          window.clearInterval(timer);
          setBreathingActive(false);
          return 0;
        }
        return value - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [breathingActive]);

  const checkInCompletion = useMemo(() => {
    const fields = [
      dailyCheckIn.mood,
      dailyCheckIn.status,
      dailyCheckIn.recoveryStatus,
      dailyCheckIn.todaysGoal,
      dailyCheckIn.journal,
      dailyCheckIn.winToday,
      dailyCheckIn.needsAttention,
    ];
    const completeCount = fields.filter((field) => field.trim().length > 0).length;
    return clampPercent((completeCount / fields.length) * 100);
  }, [dailyCheckIn]);

  const streakDays = useMemo(() => getCurrentStreak(weeklyConsistency), [weeklyConsistency]);

  const spentTotal = useMemo(
    () => budgetCategories.reduce((total, item) => total + item.spent, 0),
    [budgetCategories],
  );
  const plannedTotal = useMemo(
    () => budgetCategories.reduce((total, item) => total + item.planned, 0),
    [budgetCategories],
  );
  const remainingCash = useMemo(() => income - fixedBills - spentTotal, [fixedBills, income, spentTotal]);
  const savingsProgress = useMemo(
    () => clampPercent((emergencyFund / Math.max(savingsGoal, 1)) * 100),
    [emergencyFund, savingsGoal],
  );
  const financialStabilityScore = useMemo(() => {
    const remainingScore = clampPercent(((remainingCash + 120) / 320) * 100);
    const budgetControl = clampPercent(((plannedTotal - Math.max(spentTotal - plannedTotal, 0)) / Math.max(plannedTotal, 1)) * 100);
    return clampPercent((remainingScore * 0.35) + (savingsProgress * 0.35) + (budgetControl * 0.3));
  }, [plannedTotal, remainingCash, savingsProgress, spentTotal]);

  const completedGoals = useMemo(() => goals.filter((goal) => goal.done).length, [goals]);
  const averageGoalProgress = useMemo(
    () => clampPercent(goals.reduce((sum, goal) => sum + goal.progress, 0) / Math.max(goals.length, 1)),
    [goals],
  );

  const scoreCategories = useMemo(() => {
    const participation = clampPercent(52 + chatMessages.length * 6 + (checkInSavedAt ? 8 : 0));
    const checkins = clampPercent(58 + checkInCompletion * 0.4);
    const consistency = clampPercent(50 + streakDays * 7);
    const goalsCompleted = clampPercent((completedGoals / Math.max(goals.length, 1)) * 100);
    const recoveryEffort = dailyCheckIn.recoveryStatus.includes("Setback") ? 62 : 82;
    const accountability = dailyCheckIn.needsAttention.trim().length ? 84 : 66;
    const budgeting = financialStabilityScore;

    return [
      { key: "consistency", label: "Consistency", value: consistency },
      { key: "budgeting", label: "Budgeting", value: budgeting },
      { key: "goals", label: "Goals Completed", value: goalsCompleted },
      { key: "participation", label: "Participation", value: participation },
      { key: "checkins", label: "Check-Ins", value: checkins },
      { key: "recovery", label: "Recovery Effort", value: recoveryEffort },
      { key: "accountability", label: "Accountability", value: accountability },
    ];
  }, [
    chatMessages.length,
    checkInCompletion,
    checkInSavedAt,
    completedGoals,
    dailyCheckIn.needsAttention,
    dailyCheckIn.recoveryStatus,
    financialStabilityScore,
    goals.length,
    streakDays,
  ]);

  const fmScore = useMemo(() => {
    const total = scoreCategories.reduce((sum, category) => sum + category.value, 0);
    return clampPercent(total / Math.max(scoreCategories.length, 1));
  }, [scoreCategories]);

  const recentScoreMovement = useMemo(() => {
    const baseline = [62, 65, 67, 70, 72];
    const withLiveValue = [...baseline, fmScore];
    return withLiveValue.slice(-6);
  }, [fmScore]);

  const activeStateResources = useMemo(
    () => STATE_RESOURCE_BUNDLES.find((bundle) => bundle.code === selectedState) ?? STATE_RESOURCE_BUNDLES[0],
    [selectedState],
  );

  const packetCompletion = useMemo(() => {
    const lanes = [
      checkInCompletion,
      averageGoalProgress,
      financialStabilityScore,
      clampPercent((chatMessages.length / 8) * 100),
    ];
    return clampPercent(lanes.reduce((sum, lane) => sum + lane, 0) / lanes.length);
  }, [averageGoalProgress, chatMessages.length, checkInCompletion, financialStabilityScore]);

  const todayPriorities = useMemo(() => {
    const tasks = [
      dailyCheckIn.todaysGoal,
      remainingCash < 0
        ? "Stabilize spending today: pause non-essential purchases."
        : "Keep spending under weekly plan.",
      completedGoals < 2
        ? "Close one short-term goal before evening."
        : "Document one completed milestone for packet evidence.",
    ];
    return tasks.filter((task) => task.trim().length > 0);
  }, [completedGoals, dailyCheckIn.todaysGoal, remainingCash]);

  const categoryProgress = useMemo(() => {
    const buckets: Record<GoalTemplate["category"], number[]> = {
      employment: [],
      sobriety: [],
      housing: [],
      finances: [],
      family: [],
      education: [],
      mental: [],
    };

    goals.forEach((goal) => {
      buckets[goal.category].push(goal.progress);
    });

    return [
      { label: "Employment", value: clampPercent((buckets.employment[0] ?? 0)) },
      { label: "Sobriety", value: clampPercent((buckets.sobriety[0] ?? 0)) },
      { label: "Housing", value: clampPercent((buckets.housing[0] ?? 0)) },
      { label: "Finances", value: clampPercent((buckets.finances[0] ?? 0)) },
      { label: "Family", value: clampPercent((buckets.family[0] ?? 0)) },
      { label: "Education", value: clampPercent((buckets.education[0] ?? 0)) },
      { label: "Mental Stability", value: clampPercent((buckets.mental[0] ?? 0)) },
    ];
  }, [goals]);

  const sendCoachMessage = (raw: string) => {
    const text = raw.trim();
    if (!text) {
      return;
    }

    const userMessage: CoachMessage = {
      id: nextId(),
      role: "user",
      text,
    };
    const assistantMessage: CoachMessage = {
      id: nextId(),
      role: "coach",
      text: coachReply(text),
    };

    setChatMessages((current) => [...current, userMessage, assistantMessage]);
    setChatInput("");
  };

  const handleCheckInSave = () => {
    setWeeklyConsistency((current) => [...current.slice(1), 1]);
    setCheckInSavedAt(new Date().toLocaleTimeString());
  };

  const updateBudgetCategory = (id: string, field: "planned" | "spent", value: number) => {
    setBudgetCategories((current) =>
      current.map((category) =>
        category.id === id
          ? {
              ...category,
              [field]: Math.max(0, value),
            }
          : category,
      ),
    );
  };

  const toggleGoal = (goalId: string) => {
    setGoals((current) =>
      current.map((goal) =>
        goal.id === goalId
          ? {
              ...goal,
              done: !goal.done,
              progress: goal.done ? Math.max(55, goal.progress - 20) : 100,
            }
          : goal,
      ),
    );
  };

  const startBreathingReset = () => {
    setBreathingSeconds(60);
    setBreathingActive(true);
  };

  return (
    <main className="min-h-screen bg-[#f3f6fb] text-slate-900">
      <section className="border-b border-amber-200 bg-amber-50 px-4 py-3 text-center text-xs font-semibold uppercase tracking-[0.14em] text-amber-800 sm:px-6 lg:px-8">
        Preview Mode: Some dashboard examples are sample data. Your private plan starts fresh.
      </section>
      <section className="relative overflow-hidden bg-[#0b1220] px-4 pb-20 pt-10 text-white sm:px-6 lg:px-8">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_12%_18%,rgba(16,185,129,0.35),transparent_28%),radial-gradient(circle_at_88%_4%,rgba(249,115,22,0.22),transparent_30%),linear-gradient(160deg,#0b1220_0%,#111a2f_58%,#0b1220_100%)]" />
        <div className="mx-auto grid w-full max-w-7xl gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div>
            <p className="inline-flex rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-emerald-300">
              Employment-First Reentry Platform
            </p>
            <h1 className="fm-display mt-6 max-w-4xl text-5xl font-bold leading-[0.95] sm:text-6xl lg:text-7xl">
              Recovery, Reinvented.
            </h1>
            <p className="mt-6 max-w-3xl text-lg leading-8 text-slate-200">
              Employment-first coaching, documents, narratives, and opportunity matching for people rebuilding under pressure.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                className="rounded-2xl bg-emerald-400 px-6 py-4 text-center text-sm font-bold uppercase tracking-[0.12em] text-slate-950 transition hover:bg-emerald-300"
                href="/signup?portal=member&next=%2Fapp%2Fdashboard"
              >
                Start Free Interview
              </Link>
              <Link
                className="rounded-2xl border border-white/30 px-6 py-4 text-center text-sm font-bold uppercase tracking-[0.12em] text-white transition hover:bg-white/10"
                href="/coaches"
              >
                See How It Works
              </Link>
              <Link
                className="rounded-2xl border border-sky-300/30 px-6 py-4 text-center text-sm font-bold uppercase tracking-[0.12em] text-sky-100 transition hover:bg-sky-400/10"
                href="/portal"
              >
                Portal Access
              </Link>
            </div>
            <p className="mt-6 text-sm text-slate-300">
              Felons Melon helps you turn stuck moments into usable options: job narratives, resumes, proof documents, scripts, plans, and next steps.
            </p>
          </div>

          <aside className="rounded-[2rem] border border-white/15 bg-white/10 p-5 backdrop-blur">
            <div className="grid gap-4 rounded-[1.5rem] border border-white/20 bg-slate-950/50 p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-300">Operational Snapshot</p>
                  <p className="mt-3 text-4xl font-bold">{fmScore}<span className="text-white/45">/100</span></p>
                  <p className="mt-2 text-sm text-slate-300">FM Score (context-aware and recoverable)</p>
                </div>
                <div className="grid gap-1 text-right text-xs text-slate-300">
                  <span>{streakDays} day streak</span>
                  <span>{completedGoals} goals closed</span>
                  <span>{savingsProgress}% savings target</span>
                </div>
              </div>
              <div className="grid grid-cols-6 gap-2">
                {recentScoreMovement.map((point, index) => (
                  <div key={`hero-point-${index}`} className="flex flex-col items-center gap-1">
                    <div
                      className="w-full rounded-t-md bg-emerald-300/80 transition"
                      style={{ height: `${Math.max(18, point)}px` }}
                    />
                    <span className="text-[10px] text-slate-400">W{index + 1}</span>
                  </div>
                ))}
              </div>
              <p className="rounded-xl border border-emerald-300/20 bg-emerald-500/10 px-3 py-2 text-xs leading-5 text-emerald-200">
                Your record is not your resume. Setbacks do not erase progress, and users control what gets exported.
              </p>
            </div>
          </aside>
        </div>
      </section>

      <section className="px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <SectionTag text="Section 2" />
          <h2 className="fm-display mt-3 text-4xl font-bold text-slate-950 sm:text-5xl">More Than a Tracker</h2>
          <p className="mt-4 max-w-3xl text-base leading-8 text-slate-600">
            Felon&apos;s Melon combines practical life systems into one platform designed for real-world stability.
          </p>
          <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {HOMEPAGE_MODULE_HIGHLIGHTS.map((item) => (
              <article
                key={item.title}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <p className="text-base font-bold text-slate-900">{item.title}</p>
                <p className="mt-2 text-sm leading-6 text-slate-600">{item.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="px-4 py-6 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl rounded-[2rem] border border-slate-200 bg-white p-6">
          <SectionTag text="Section 3" />
          <h2 className="fm-display mt-3 text-4xl font-bold text-slate-950 sm:text-5xl">
            FM Helps Build Behavioral Proof
          </h2>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-600">
            Most systems only track mistakes. Felon&apos;s Melon tracks consistency, follow-through, planning, accountability, growth, stability, participation, and progress over time.
          </p>
          <div className="mt-8 grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Timeline Layer</p>
              <div className="mt-4 grid gap-3">
                {["Week 1: Daily structure re-established", "Week 2: Budget stabilized and urgent bills prioritized", "Week 3: Recovery participation and goal follow-through", "Week 4: Support packet proof lanes unlocked"].map((item) => (
                  <div key={item} className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700">
                    {item}
                  </div>
                ))}
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {BEHAVIORAL_PROOF_SIGNALS.map((signal) => (
                <div key={signal.label} className="rounded-2xl border border-slate-200 bg-white p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">{signal.label}</p>
                  <p
                    className={`mt-3 text-sm font-semibold ${
                      signal.tone === "emerald"
                        ? "text-emerald-700"
                        : signal.tone === "amber"
                          ? "text-amber-700"
                          : "text-sky-700"
                    }`}
                  >
                    {signal.value}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="px-4 py-10 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl rounded-[2rem] border border-slate-200 bg-[#0f172a] p-6 text-slate-100">
          <SectionTag text="Section 4" />
          <h2 className="fm-display mt-3 text-4xl font-bold text-white sm:text-5xl">Just Left Prison?</h2>
          <p className="mt-4 max-w-3xl text-base leading-8 text-slate-300">
            The outside world runs on different rules. Felon&apos;s Melon helps translate prison survival behavior into outside-world stability without shame or fake motivation.
          </p>
          <div className="mt-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {[
              "Hypervigilance",
              "Structure loss",
              "Social recalibration",
              "Information overload",
              "Emotional regulation",
              "Rebuilding trust",
              "Daily routines",
              "Financial survival",
              "Identity rebuilding",
            ].map((topic) => (
              <div key={topic} className="rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-slate-200">
                {topic}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="px-4 py-10 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <SectionTag text="Your FM System" />
          <h2 className="fm-display mt-3 text-4xl font-bold text-slate-950 sm:text-5xl">
            Interactive Tools Built for Your Recovery
          </h2>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-600">
            FM combines practical tools to track progress, organize proof, plan next steps, and build the evidence you need for parole, sentencing, housing, jobs, and treatment support.
          </p>

          <div className="mt-8 grid gap-6">
            <ModuleShell
              title="1) Daily Check-In Module"
              description="Track mood, stress, recovery status, goals, and daily context. Save check-ins to update streak and consistency visuals."
            >
              <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="grid gap-2 text-sm text-slate-600">
                    Mood
                    <select
                      className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900"
                      onChange={(event) =>
                        setDailyCheckIn((current) => ({ ...current, mood: event.target.value }))
                      }
                      value={dailyCheckIn.mood}
                    >
                      {moodOptions.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="grid gap-2 text-sm text-slate-600">
                    Status
                    <select
                      className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900"
                      onChange={(event) =>
                        setDailyCheckIn((current) => ({ ...current, status: event.target.value }))
                      }
                      value={dailyCheckIn.status}
                    >
                      {statusOptions.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="grid gap-2 text-sm text-slate-600 sm:col-span-2">
                    Stress level ({dailyCheckIn.stress}/10)
                    <input
                      className="w-full accent-emerald-600"
                      max={10}
                      min={0}
                      onChange={(event) =>
                        setDailyCheckIn((current) => ({
                          ...current,
                          stress: Number(event.target.value),
                        }))
                      }
                      type="range"
                      value={dailyCheckIn.stress}
                    />
                  </label>
                  <label className="grid gap-2 text-sm text-slate-600 sm:col-span-2">
                    Sobriety / recovery status
                    <select
                      className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900"
                      onChange={(event) =>
                        setDailyCheckIn((current) => ({
                          ...current,
                          recoveryStatus: event.target.value,
                        }))
                      }
                      value={dailyCheckIn.recoveryStatus}
                    >
                      {recoveryOptions.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="grid gap-2 text-sm text-slate-600 sm:col-span-2">
                    Today&apos;s goal
                    <input
                      className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900"
                      onChange={(event) =>
                        setDailyCheckIn((current) => ({ ...current, todaysGoal: event.target.value }))
                      }
                      value={dailyCheckIn.todaysGoal}
                    />
                  </label>
                  <label className="grid gap-2 text-sm text-slate-600 sm:col-span-2">
                    Quick journal / check-in
                    <textarea
                      className="min-h-24 rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900"
                      onChange={(event) =>
                        setDailyCheckIn((current) => ({ ...current, journal: event.target.value }))
                      }
                      placeholder="What is true right now?"
                      value={dailyCheckIn.journal}
                    />
                  </label>
                  <label className="grid gap-2 text-sm text-slate-600">
                    Win today
                    <input
                      className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900"
                      onChange={(event) =>
                        setDailyCheckIn((current) => ({ ...current, winToday: event.target.value }))
                      }
                      placeholder="One thing that went right"
                      value={dailyCheckIn.winToday}
                    />
                  </label>
                  <label className="grid gap-2 text-sm text-slate-600">
                    Needs attention
                    <input
                      className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900"
                      onChange={(event) =>
                        setDailyCheckIn((current) => ({
                          ...current,
                          needsAttention: event.target.value,
                        }))
                      }
                      placeholder="One risk to stabilize"
                      value={dailyCheckIn.needsAttention}
                    />
                  </label>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <div className="grid gap-4">
                    <ProgressRing label="Check-In Completion" value={checkInCompletion} />
                    <div className="rounded-xl border border-slate-200 bg-white p-3">
                      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">Current streak</p>
                      <p className="mt-2 text-3xl font-bold text-slate-900">{streakDays} days</p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-3">
                      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">Weekly consistency</p>
                      <div className="mt-3 grid grid-cols-7 gap-1">
                        {weeklyConsistency.map((point, index) => (
                          <div
                            key={`consistency-${index}`}
                            className={`h-8 rounded-md border ${
                              point === 1
                                ? "border-emerald-300 bg-emerald-200/80"
                                : "border-slate-300 bg-slate-100"
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    <button
                      className="rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-700"
                      onClick={handleCheckInSave}
                      type="button"
                    >
                      Save Check-In
                    </button>
                    {checkInSavedAt ? (
                      <p className="text-xs text-slate-500">Saved at {checkInSavedAt}</p>
                    ) : null}
                  </div>
                </div>
              </div>
            </ModuleShell>

            <ModuleShell
              title="2) FM Score Module"
              description="Visible, contextual scoring with recoverable movement. Designed to reinforce growth, not punish setbacks."
            >
              <div className="grid gap-5 lg:grid-cols-[0.8fr_1.2fr]">
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-700">FM Score</p>
                  <p className="mt-3 text-5xl font-bold text-emerald-800">{fmScore}</p>
                  <p className="text-sm text-emerald-700">Structured stability index</p>
                  <p className="mt-4 rounded-lg border border-emerald-200 bg-white px-3 py-2 text-sm text-slate-700">
                    Setbacks do not erase progress.
                  </p>
                  <div className="mt-4 grid grid-cols-6 gap-2">
                    {recentScoreMovement.map((point, index) => (
                      <div key={`score-movement-${index}`} className="flex flex-col items-center gap-1">
                        <div
                          className="w-full rounded-sm bg-emerald-500/80"
                          style={{ height: `${Math.max(20, point)}px` }}
                        />
                        <span className="text-[10px] text-slate-500">D{index + 1}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="grid gap-3">
                  {scoreCategories.map((category) => (
                    <div key={category.key} className="rounded-xl border border-slate-200 bg-white p-3">
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-sm font-semibold text-slate-800">{category.label}</p>
                        <p className="text-sm font-bold text-slate-900">{category.value}</p>
                      </div>
                      <div className="mt-2 h-2 rounded-full bg-slate-200">
                        <div
                          className="h-full rounded-full bg-slate-900 transition-all duration-300"
                          style={{ width: `${category.value}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </ModuleShell>

            <ModuleShell
              title="3) Budget Module"
              description="Simple and practical money planning with income tracking, bills, spending categories, savings goals, and stability scoring."
            >
              <div className="grid gap-5 xl:grid-cols-[1fr_1fr]">
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="grid gap-2 text-sm text-slate-600">
                    Weekly income
                    <input
                      className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900"
                      onChange={(event) => setIncome(Number(event.target.value))}
                      type="number"
                      value={income}
                    />
                  </label>
                  <label className="grid gap-2 text-sm text-slate-600">
                    Fixed bills
                    <input
                      className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900"
                      onChange={(event) => setFixedBills(Number(event.target.value))}
                      type="number"
                      value={fixedBills}
                    />
                  </label>
                  <label className="grid gap-2 text-sm text-slate-600">
                    Savings goal
                    <input
                      className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900"
                      onChange={(event) => setSavingsGoal(Number(event.target.value))}
                      type="number"
                      value={savingsGoal}
                    />
                  </label>
                  <label className="grid gap-2 text-sm text-slate-600">
                    Emergency fund
                    <input
                      className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900"
                      onChange={(event) => setEmergencyFund(Number(event.target.value))}
                      type="number"
                      value={emergencyFund}
                    />
                  </label>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 sm:col-span-2">
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Weekly budget summary</p>
                    <p className="mt-2 text-sm text-slate-700">Income: {formatMoney(income)}</p>
                    <p className="text-sm text-slate-700">Bills: {formatMoney(fixedBills)}</p>
                    <p className="text-sm text-slate-700">Planned spending: {formatMoney(plannedTotal)}</p>
                    <p className={`mt-2 text-sm font-semibold ${remainingCash < 0 ? "text-red-700" : "text-emerald-700"}`}>
                      Remaining cash: {formatMoney(remainingCash)}
                    </p>
                  </div>
                </div>

                <div className="grid gap-3">
                  <div className="rounded-xl border border-slate-200 bg-white p-3">
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Financial stability score</p>
                    <p className="mt-2 text-3xl font-bold text-slate-900">{financialStabilityScore}</p>
                    <div className="mt-2 h-2 rounded-full bg-slate-200">
                      <div className="h-full rounded-full bg-emerald-500" style={{ width: `${financialStabilityScore}%` }} />
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-3">
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Savings progress</p>
                    <p className="mt-2 text-2xl font-bold text-slate-900">{savingsProgress}%</p>
                    <div className="mt-2 h-2 rounded-full bg-slate-200">
                      <div className="h-full rounded-full bg-sky-500" style={{ width: `${savingsProgress}%` }} />
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-5 grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-sm font-semibold text-slate-800">Monthly spending categories</p>
                {budgetCategories.map((category) => (
                  <div key={category.id} className="grid gap-2 rounded-xl border border-slate-200 bg-white p-3 sm:grid-cols-[1.4fr_1fr_1fr]">
                    <p className="text-sm font-semibold text-slate-800">{category.name}</p>
                    <label className="grid gap-1 text-xs text-slate-500">
                      Planned
                      <input
                        className="rounded-md border border-slate-300 px-2 py-1 text-sm text-slate-900"
                        onChange={(event) =>
                          updateBudgetCategory(category.id, "planned", Number(event.target.value))
                        }
                        type="number"
                        value={category.planned}
                      />
                    </label>
                    <label className="grid gap-1 text-xs text-slate-500">
                      Spent
                      <input
                        className="rounded-md border border-slate-300 px-2 py-1 text-sm text-slate-900"
                        onChange={(event) =>
                          updateBudgetCategory(category.id, "spent", Number(event.target.value))
                        }
                        type="number"
                        value={category.spent}
                      />
                    </label>
                    <div className="sm:col-span-3">
                      <div className="h-2 rounded-full bg-slate-200">
                        <div
                          className={`h-full rounded-full ${category.spent > category.planned ? "bg-amber-500" : "bg-emerald-500"}`}
                          style={{
                            width: `${clampPercent((category.spent / Math.max(category.planned, 1)) * 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </ModuleShell>

            <ModuleShell
              title="4) CBI / Thinking Tools Module"
              description="Interactive cognitive-behavioral tools for identifying triggers, interrupting impulses, and rebuilding stable responses."
            >
              <div className="grid gap-5 xl:grid-cols-[0.95fr_1.05fr]">
                <div className="grid gap-3">
                  <label className="grid gap-2 text-sm text-slate-600">
                    Trigger identification
                    <select
                      className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900"
                      onChange={(event) => setSelectedTrigger(event.target.value)}
                      value={selectedTrigger}
                    >
                      {triggerOptions.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="grid gap-2 text-sm text-slate-600">
                    Thought pattern tracking
                    <textarea
                      className="min-h-24 rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900"
                      onChange={(event) => setThoughtPattern(event.target.value)}
                      placeholder="What story is running in your head?"
                      value={thoughtPattern}
                    />
                  </label>

                  <label className="grid gap-2 text-sm text-slate-600">
                    Response reframing
                    <textarea
                      className="min-h-24 rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900"
                      onChange={(event) => setReframedResponse(event.target.value)}
                      placeholder="What is the more stable response?"
                      value={reframedResponse}
                    />
                  </label>

                  <label className="grid gap-2 text-sm text-slate-600">
                    Pause and evaluate prompt
                    <input
                      className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900"
                      onChange={(event) => setPausePrompt(event.target.value)}
                      placeholder="What are the next 24-hour consequences?"
                      value={pausePrompt}
                    />
                  </label>

                  <button
                    className={`rounded-xl px-4 py-3 text-sm font-semibold transition ${
                      completedImpulseReset
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-slate-900 text-white hover:bg-slate-700"
                    }`}
                    onClick={() => setCompletedImpulseReset((current) => !current)}
                    type="button"
                  >
                    {completedImpulseReset
                      ? "Impulse interruption logged"
                      : "Run impulse interruption exercise"}
                  </button>

                  <p className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs leading-5 text-slate-600">
                    Active trigger: {selectedTrigger}. Stable response is built by naming the pattern, pausing, and choosing next actions aligned with long-term outcomes.
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {LESSON_CARDS.map((lesson) => (
                    <div key={lesson.title} className="rounded-xl border border-slate-200 bg-white p-3">
                      <p className="text-sm font-bold text-slate-900">{lesson.title}</p>
                      <p className="mt-2 text-xs leading-6 text-slate-600">{lesson.summary}</p>
                    </div>
                  ))}
                </div>
              </div>
            </ModuleShell>

            <ModuleShell
              id="ai-module"
              title="5) AI Coach Module"
              description="One unified coach identity with practical chat guidance, action cards, and quick suggestions."
            >
              <div className="grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-slate-900">Sparky Coach</p>
                    <span className="rounded-full border border-slate-300 px-3 py-1 text-xs text-slate-600">Grounded + practical</span>
                  </div>
                  <div className="mt-4 grid max-h-72 gap-3 overflow-y-auto pr-1">
                    {chatMessages.map((message) => (
                      <div
                        key={message.id}
                        className={`rounded-xl px-3 py-2 text-sm leading-6 ${
                          message.role === "coach"
                            ? "border border-slate-200 bg-white text-slate-700"
                            : "ml-auto max-w-[85%] bg-slate-900 text-white"
                        }`}
                      >
                        {message.text}
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {[
                      "Help me plan today",
                      "I need budgeting help",
                      "I feel overwhelmed",
                      "Break down my job goals",
                    ].map((suggestion) => (
                      <button
                        key={suggestion}
                        className="rounded-full border border-slate-300 bg-white px-3 py-1 text-xs text-slate-700 transition hover:border-slate-400"
                        onClick={() => sendCoachMessage(suggestion)}
                        type="button"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>

                  <div className="mt-3 flex gap-2">
                    <input
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                      onChange={(event) => setChatInput(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          event.preventDefault();
                          sendCoachMessage(chatInput);
                        }
                      }}
                      placeholder="Ask Sparky for structure, planning, or reentry guidance."
                      value={chatInput}
                    />
                    <button
                      className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-700"
                      onClick={() => sendCoachMessage(chatInput)}
                      type="button"
                    >
                      Send
                    </button>
                  </div>
                </div>

                <div className="grid gap-3">
                  {[
                    "Goal breakdowns",
                    "Accountability reminders",
                    "Emotional regulation prompts",
                    "Task planning",
                    "Budgeting help",
                    "Reentry guidance",
                    "Crisis escalation suggestions",
                  ].map((capability) => (
                    <div key={capability} className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700">
                      {capability}
                    </div>
                  ))}
                </div>
              </div>
            </ModuleShell>

            <ModuleShell
              id="support-packet-demo"
              title="6) Support Packet Module"
              description="Turn progress into optional user-controlled exports for employers, housing, legal systems, treatment providers, and supporters."
            >
              <div className="grid gap-5 xl:grid-cols-[0.9fr_1.1fr]">
                <div className="grid gap-3">
                  {[
                    `Consistency metrics: ${checkInCompletion}%`,
                    `Goals completed: ${completedGoals}/${goals.length}`,
                    `Participation history: ${chatMessages.length} coach interactions`,
                    `Budgeting progress: stability score ${financialStabilityScore}`,
                    `Milestone tracking: ${averageGoalProgress}%`,
                    `Recovery participation: ${dailyCheckIn.recoveryStatus}`,
                    "Employment readiness indicators: active goals + follow-up tracking",
                  ].map((line) => (
                    <div key={line} className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700">
                      {line}
                    </div>
                  ))}

                  <Link
                    className="rounded-xl bg-slate-900 px-4 py-3 text-center text-sm font-semibold text-white transition hover:bg-slate-700"
                    href="/support-packet/preview"
                  >
                    Preview Packet
                  </Link>

                  <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs leading-5 text-emerald-800">
                    User-controlled exports only. Nothing is auto-shared. Users decide what to export, when, and with whom.
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <div className="rounded-xl border border-slate-300 bg-white p-4 shadow-sm">
                    <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">Support Packet Preview</p>
                        <p className="mt-1 text-lg font-bold text-slate-900">Structured Progress Summary</p>
                      </div>
                      <span className="rounded-full bg-emerald-100 px-2 py-1 text-xs font-semibold text-emerald-800">Mock PDF</span>
                    </div>
                    <div className="mt-4 grid gap-2 text-sm text-slate-700">
                      <p>FM Score: {fmScore}</p>
                      <p>Check-in streak: {streakDays} days</p>
                      <p>Financial stability: {financialStabilityScore}</p>
                      <p>Goal completion: {completedGoals}/{goals.length}</p>
                      <p>Packet readiness: {packetCompletion}%</p>
                    </div>
                    <Link
                      className="mt-4 inline-flex rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold uppercase tracking-[0.1em] text-slate-700 transition hover:bg-slate-100"
                      href="/support-packet/preview"
                    >
                      Open full preview page
                    </Link>
                  </div>
                </div>
              </div>
            </ModuleShell>

            <ModuleShell
              title="7) State Resource Module"
              description="State-by-state resource interface with housing, jobs, ID guidance, treatment, food, transportation, legal aid, and probation/parole support."
            >
              <div className="grid gap-5">
                <div className="flex flex-wrap items-center gap-3">
                  <label className="text-sm text-slate-600" htmlFor="state-select">
                    Select state
                  </label>
                  <select
                    className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                    id="state-select"
                    onChange={(event) => setSelectedState(event.target.value)}
                    value={selectedState}
                  >
                    {STATE_RESOURCE_BUNDLES.map((state) => (
                      <option key={state.code} value={state.code}>
                        {state.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  {(Object.keys(RESOURCE_CATEGORY_LABELS) as StateResourceCategory[]).map((category) => {
                    const item = activeStateResources.categories[category][0];
                    return (
                      <div key={category} className="rounded-xl border border-slate-200 bg-white p-3">
                        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">
                          {RESOURCE_CATEGORY_LABELS[category]}
                        </p>
                        <p className="mt-2 text-sm font-semibold text-slate-900">{item?.title ?? "Coming soon"}</p>
                        <p className="mt-2 text-xs leading-5 text-slate-600">{item?.detail ?? "Expanding this module."}</p>
                        {item?.phone ? <p className="mt-2 text-xs text-slate-500">{item.phone}</p> : null}
                      </div>
                    );
                  })}
                </div>
              </div>
            </ModuleShell>

            <ModuleShell
              title="8) Goal System Module"
              description="Track short-term and weekly goals with milestones, progress bars, and achievement badges across life categories."
            >
              <div className="grid gap-5 xl:grid-cols-[1fr_1fr]">
                <div className="grid gap-3">
                  {goals.map((goal) => (
                    <label key={goal.id} className="rounded-xl border border-slate-200 bg-white p-3">
                      <div className="flex items-start gap-3">
                        <input
                          checked={goal.done}
                          className="mt-1 h-4 w-4 accent-emerald-600"
                          onChange={() => toggleGoal(goal.id)}
                          type="checkbox"
                        />
                        <div className="w-full">
                          <p className={`text-sm font-semibold ${goal.done ? "text-slate-500 line-through" : "text-slate-900"}`}>
                            {goal.title}
                          </p>
                          <p className="mt-1 text-xs uppercase tracking-[0.12em] text-slate-500">
                            {goal.horizon === "short" ? "Short-term" : "Weekly"} | {goal.category}
                          </p>
                          <div className="mt-2 h-2 rounded-full bg-slate-200">
                            <div className="h-full rounded-full bg-emerald-500" style={{ width: `${goal.progress}%` }} />
                          </div>
                        </div>
                      </div>
                    </label>
                  ))}
                </div>
                <div className="grid gap-3">
                  <div className="rounded-xl border border-slate-200 bg-white p-4">
                    <p className="text-sm font-semibold text-slate-900">Milestone status</p>
                    <p className="mt-2 text-3xl font-bold text-slate-900">{averageGoalProgress}%</p>
                    <p className="text-xs text-slate-500">Average completion across active goals</p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-4">
                    <p className="text-sm font-semibold text-slate-900">Achievement badges</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {[
                        "Routine Builder",
                        "Recovery Consistency",
                        "Budget Stabilizer",
                        "Trust Rebuilder",
                      ].map((badge) => (
                        <span
                          key={badge}
                          className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800"
                        >
                          {badge}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-4">
                    <p className="text-sm font-semibold text-slate-900">Category progress</p>
                    <div className="mt-3 grid gap-2">
                      {categoryProgress.map((item) => (
                        <div key={item.label}>
                          <div className="flex items-center justify-between text-xs text-slate-600">
                            <span>{item.label}</span>
                            <span>{item.value}%</span>
                          </div>
                          <div className="mt-1 h-1.5 rounded-full bg-slate-200">
                            <div className="h-full rounded-full bg-slate-900" style={{ width: `${item.value}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </ModuleShell>

            <ModuleShell
              title="9) Crisis Support Module"
              description="Non-emergency stabilization tools for overwhelm: grounding prompts, breathing timer, support reminders, and escalation guidance."
            >
              <div className="grid gap-4">
                <button
                  className="w-full rounded-xl bg-amber-100 px-4 py-3 text-sm font-semibold text-amber-900 transition hover:bg-amber-200 sm:w-auto"
                  onClick={() => setShowCrisisPanel((current) => !current)}
                  type="button"
                >
                  I&apos;m overwhelmed
                </button>

                {showCrisisPanel ? (
                  <div className="grid gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-4">
                    <p className="text-sm text-amber-900">
                      You are not failing. We are slowing things down and stabilizing the next hour.
                    </p>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <button
                        className="rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-700"
                        onClick={startBreathingReset}
                        type="button"
                      >
                        Start 60-second breathing timer
                      </button>
                      <div className="rounded-xl border border-amber-300 bg-white px-4 py-3 text-sm text-slate-700">
                        Timer: {breathingSeconds}s {breathingActive ? "(active)" : "(ready)"}
                      </div>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="rounded-xl border border-amber-300 bg-white p-3 text-sm text-slate-700">
                        <p className="font-semibold text-slate-900">Grounding exercise</p>
                        <p className="mt-2 text-xs leading-5">
                          Name 5 things you can see, 4 you can feel, 3 you can hear, 2 you can smell, 1 you can taste.
                        </p>
                      </div>
                      <div className="rounded-xl border border-amber-300 bg-white p-3 text-sm text-slate-700">
                        <p className="font-semibold text-slate-900">Support reminder</p>
                        <p className="mt-2 text-xs leading-5">Contact your sponsor, trusted friend, or case worker before isolation grows.</p>
                      </div>
                    </div>
                    <div className="rounded-xl border border-amber-300 bg-white px-4 py-3 text-xs leading-5 text-slate-700">
                      Escalation guidance: if safety risk rises, contact local crisis resources, 988, or emergency services.
                      This tool is for stabilization support and is not medical treatment.
                    </div>
                  </div>
                ) : null}
              </div>
            </ModuleShell>

            <ModuleShell
              title="10) Dashboard Experience Module"
              description="Full dashboard preview combining score, streaks, goals, budget signals, AI insights, priorities, and packet readiness."
            >
              <div className="grid gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                  <div className="rounded-xl border border-slate-200 bg-white p-3">
                    <p className="text-xs uppercase tracking-[0.16em] text-slate-500">FM Score</p>
                    <p className="mt-2 text-3xl font-bold text-slate-900">{fmScore}</p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-3">
                    <p className="text-xs uppercase tracking-[0.16em] text-slate-500">Streak</p>
                    <p className="mt-2 text-3xl font-bold text-slate-900">{streakDays} days</p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-3">
                    <p className="text-xs uppercase tracking-[0.16em] text-slate-500">Goals</p>
                    <p className="mt-2 text-3xl font-bold text-slate-900">{completedGoals}/{goals.length}</p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-3">
                    <p className="text-xs uppercase tracking-[0.16em] text-slate-500">Packet Progress</p>
                    <p className="mt-2 text-3xl font-bold text-slate-900">{packetCompletion}%</p>
                  </div>
                </div>

                <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
                  <div className="rounded-xl border border-slate-200 bg-white p-4">
                    <p className="text-sm font-semibold text-slate-900">Today&apos;s priorities</p>
                    <ul className="mt-3 grid gap-2 text-sm text-slate-700">
                      {todayPriorities.map((priority) => (
                        <li key={priority} className="rounded-lg border border-slate-200 px-3 py-2">
                          {priority}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-4">
                    <p className="text-sm font-semibold text-slate-900">AI insight</p>
                    <p className="mt-3 text-sm leading-7 text-slate-700">
                      Pattern read: when stress rises above 7, your follow-through drops. The best stabilizer is a 15-minute structured task with immediate proof logging.
                    </p>
                    <p className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                      Motivational indicator: progress is contextual, recoverable, and compounding.
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <p className="text-sm font-semibold text-slate-900">Budgeting summary</p>
                  <div className="mt-3 grid gap-2 sm:grid-cols-3">
                    <p className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700">
                      Income: {formatMoney(income)}
                    </p>
                    <p className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700">
                      Bills + spending: {formatMoney(fixedBills + spentTotal)}
                    </p>
                    <p className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700">
                      Remaining: {formatMoney(remainingCash)}
                    </p>
                  </div>
                </div>
              </div>
            </ModuleShell>

            <FMTokenizationWorkbench />
          </div>
        </div>
      </section>

      <section className="px-4 py-10 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl rounded-[2rem] border border-slate-200 bg-white p-6">
          <SectionTag text="Section 5" />
          <h2 className="fm-display mt-3 text-4xl font-bold text-slate-950 sm:text-5xl">Turn Progress Into Proof</h2>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-600">
            Generate structured support packets showing goals completed, check-in consistency, budgeting progress, participation, accountability, recovery efforts, milestones, and achievements.
          </p>
          <p className="mt-3 text-sm leading-7 text-slate-600">
            Packets can be shared with employers, landlords, treatment providers, probation/parole, courts, family, sponsors, or support systems.
          </p>
          <p className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs leading-5 text-emerald-800">
            Export control is always user-owned and optional.
          </p>
        </div>
      </section>

      <section className="px-4 py-10 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl rounded-[2rem] border border-slate-200 bg-[#0f172a] p-6 text-white">
          <SectionTag text="Coaches" />
          <h2 className="fm-display mt-3 text-4xl font-bold text-white sm:text-5xl">Meet Sparky and Nikola</h2>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-300">
            Sparky expands options when pressure steals your words. Nikola turns chaos into systems. When the tone is wrong, Felons Melon switches modes instead of forcing one personality on every person.
          </p>
          <Link
            className="mt-6 inline-flex rounded-2xl bg-emerald-400 px-6 py-4 text-sm font-bold uppercase tracking-[0.12em] text-slate-950 transition hover:bg-emerald-300"
            href="/coaches"
          >
            Choose Your Coach
          </Link>
        </div>
      </section>

      <section className="px-4 py-10 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl rounded-[2rem] border border-slate-200 bg-white p-6">
          <SectionTag text="Employers" />
          <h2 className="fm-display mt-3 text-4xl font-bold text-slate-950 sm:text-5xl">
            Better screening. Better stories. Better hires.
          </h2>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-600">
            Felons Melon helps candidates translate lived experience, work history, readiness, and recovery progress into employer-readable narratives and screening sheets.
          </p>
        </div>
      </section>

      <section className="px-4 py-10 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl rounded-[2rem] border border-slate-200 bg-white p-6">
          <SectionTag text="Section 6" />
          <h2 className="fm-display mt-3 text-4xl font-bold text-slate-950 sm:text-5xl">AI That Helps Without Judging</h2>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-600">
            FM uses AI to organize goals, rewrite negative narratives, build practical plans, process setbacks, identify patterns, and break down overwhelming tasks.
          </p>
          <p className="mt-3 text-sm leading-7 text-slate-600">
            Human-centered guidance means practical support without robotic language, surveillance framing, or authoritarian tone.
          </p>
        </div>
      </section>

      <section className="px-4 py-10 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl rounded-[2rem] border border-slate-200 bg-white p-6">
          <SectionTag text="Section 7" />
          <h2 className="fm-display mt-3 text-4xl font-bold text-slate-950 sm:text-5xl">Built For Real Life</h2>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {[
              "Recently incarcerated individuals",
              "Recovery participants",
              "Treatment graduates",
              "Halfway house residents",
              "People rebuilding after addiction",
              "People recovering from instability",
              "Anyone trying to rebuild structure and trust",
            ].map((item) => (
              <div key={item} className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
                {item}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="px-4 pb-16 pt-10 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl rounded-[2rem] border border-slate-200 bg-[#0f172a] p-6 text-white">
          <SectionTag text="Section 8" />
          <h2 className="fm-display mt-3 text-4xl font-bold text-white sm:text-5xl">
            Building Stability Infrastructure
          </h2>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-300">
            Felon&apos;s Melon is designed to grow into a distributed support system combining behavioral tools, accountability systems, AI guidance, local resources, practical planning, and measurable progress.
          </p>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {[
              "Modular state systems",
              "Future local AI inference",
              "Scalable state resource expansion",
              "Sponsor and organization dashboards",
              "Employer packet exports",
              "Parole/probation integrations",
              "Offline-friendly mobile usage",
              "Privacy-preserving user data ownership",
            ].map((item) => (
              <div key={item} className="rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-slate-200">
                {item}
              </div>
            ))}
          </div>
          <p className="mt-6 text-sm text-slate-300">
            Mission: help people rebuild sustainable lives through structure, dignity, and proof of progress.
          </p>
        </div>
      </section>
    </main>
  );
}
