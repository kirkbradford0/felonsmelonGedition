"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  TREATMENT_SCHEDULE_TEMPLATES,
  USER_OPERATING_MODES,
  loadUserTreatmentSchedule,
  saveClientSessionContextPatch,
  saveInterviewPrecheckedAreas,
  saveUserTreatmentSchedule,
  type SavedUserTreatmentSchedule,
  type ScheduleDayOfWeek,
  type TreatmentScheduleTemplateId,
  type TreatmentTimeBlock,
  type UserOperatingMode,
} from "../../lib/fm-master-flow";

const DAYS_OF_WEEK: ScheduleDayOfWeek[] = [
  "Mon",
  "Tue",
  "Wed",
  "Thu",
  "Fri",
  "Sat",
  "Sun",
];

const FM_TIME_SLOTS = [
  { value: "06:00", label: "6:00 AM" },
  { value: "07:00", label: "7:00 AM" },
  { value: "08:00", label: "8:00 AM" },
  { value: "09:00", label: "9:00 AM" },
  { value: "10:00", label: "10:00 AM" },
  { value: "11:00", label: "11:00 AM" },
  { value: "12:00", label: "12:00 PM" },
  { value: "13:00", label: "1:00 PM" },
  { value: "14:00", label: "2:00 PM" },
  { value: "15:00", label: "3:00 PM" },
  { value: "15:30", label: "3:30 PM" },
  { value: "16:00", label: "4:00 PM" },
  { value: "16:30", label: "4:30 PM" },
  { value: "17:00", label: "5:00 PM" },
  { value: "18:00", label: "6:00 PM" },
  { value: "19:00", label: "7:00 PM" },
  { value: "20:00", label: "8:00 PM" },
  { value: "21:00", label: "9:00 PM" },
] as const;

type TreatmentScheduleJugglerProps = {
  onModeOrAttendanceChange?: (patch: {
    userMode?: UserOperatingMode;
    attendanceLogged?: boolean;
  }) => void;
};

export default function TreatmentScheduleJuggler({
  onModeOrAttendanceChange,
}: TreatmentScheduleJugglerProps) {
  const [schedule, setSchedule] = useState<SavedUserTreatmentSchedule>(() =>
    loadUserTreatmentSchedule(),
  );
  const [showAddBlock, setShowAddBlock] = useState(false);
  const [customLabel, setCustomLabel] = useState("");
  const [customKind, setCustomKind] =
    useState<TreatmentTimeBlock["kind"]>("po_checkin");
  const [customStart, setCustomStart] = useState("15:30");
  const [customEnd, setCustomEnd] = useState("16:30");
  const [customDays, setCustomDays] = useState<ScheduleDayOfWeek[]>(["Tue"]);

  useEffect(() => {
    setSchedule(loadUserTreatmentSchedule());
  }, []);

  const activeTemplate = TREATMENT_SCHEDULE_TEMPLATES[schedule.templateId];
  const activeMode = USER_OPERATING_MODES[schedule.userMode];

  const allBlocks = useMemo(
    () => [...activeTemplate.blocks, ...schedule.customBlocks],
    [activeTemplate.blocks, schedule.customBlocks],
  );

  function updateSchedule(next: SavedUserTreatmentSchedule) {
    setSchedule(next);
    saveUserTreatmentSchedule(next);
  }

  function handleSelectTemplate(templateId: TreatmentScheduleTemplateId) {
    const tpl = TREATMENT_SCHEDULE_TEMPLATES[templateId];
    const modeDef = USER_OPERATING_MODES[tpl.recommendedUserMode];

    const next: SavedUserTreatmentSchedule = {
      ...schedule,
      templateId,
      userMode: tpl.recommendedUserMode,
    };
    updateSchedule(next);

    // Sync userMode & recommended triage categories into the master flow state
    saveInterviewPrecheckedAreas(modeDef.priorityCategories);
    saveClientSessionContextPatch({
      userMode: tpl.recommendedUserMode,
      lane: modeDef.lane,
    });
    onModeOrAttendanceChange?.({ userMode: tpl.recommendedUserMode });
  }

  function handleSelectUserMode(userMode: UserOperatingMode) {
    const modeDef = USER_OPERATING_MODES[userMode];
    const next: SavedUserTreatmentSchedule = {
      ...schedule,
      userMode,
      templateId: modeDef.defaultScheduleTemplate,
    };
    updateSchedule(next);

    saveInterviewPrecheckedAreas(modeDef.priorityCategories);
    saveClientSessionContextPatch({
      userMode,
      lane: modeDef.lane,
    });
    onModeOrAttendanceChange?.({ userMode });
  }

  function handleAddCustomBlock(event: React.FormEvent) {
    event.preventDefault();
    if (!customLabel.trim() || customDays.length === 0) return;

    const newBlock: TreatmentTimeBlock = {
      id: `custom-${Date.now()}`,
      label: customLabel.trim(),
      kind: customKind,
      days: customDays,
      startTime: customStart,
      endTime: customEnd,
      hoursPerDay: 1,
      notes: "User-added schedule coordination block",
    };

    updateSchedule({
      ...schedule,
      customBlocks: [...schedule.customBlocks, newBlock],
    });
    setCustomLabel("");
    setShowAddBlock(false);
  }

  function handleLogAttendance() {
    if (schedule.attendanceLoggedToday) return;
    updateSchedule({
      ...schedule,
      attendanceLoggedToday: true,
    });
    onModeOrAttendanceChange?.({ attendanceLogged: true });
  }

  return (
    <section
      aria-label="Recovery & Treatment Schedule Juggler and User Mode Selector"
      className="rounded-2xl border border-[#1e2e1e] bg-[#0e150e] p-5 font-mono sm:p-6"
    >
      {/* Top Row: User Operating Mode Selector (Adjusts Triage & Dashboard) */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#1c2b1c] pb-5">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#00FF41]">
            USER OPERATING MODE &amp; RECOVERY SCHEDULE JUGGLER
          </p>
          <h2 className="mt-1 font-sans text-xl font-bold text-white sm:text-2xl">
            Block your treatment hours first so work, PO check-ins, and triage fit around them.
          </h2>
          <p className="mt-1 font-sans text-xs text-[#9aab9a]">
            Switching your <strong>User Mode</strong> automatically updates your treatment block
            template, Nikola&apos;s work-shift filter, and your priority categories in{" "}
            <Link href="/start/triage" className="text-[#00FF41] underline">
              /start/triage
            </Link>
            .
          </p>
        </div>

        <button
          type="button"
          onClick={handleLogAttendance}
          disabled={schedule.attendanceLoggedToday}
          className="shrink-0 rounded-xl bg-[#00FF41] px-4 py-2.5 text-xs font-black uppercase tracking-wider text-[#050805] transition hover:brightness-110 disabled:opacity-50"
        >
          {schedule.attendanceLoggedToday
            ? "✓ Treatment Attendance Verified Today"
            : "Log Today's Treatment Attendance (+1 Proof) →"}
        </button>
      </div>

      {/* 1. User Operating Mode Selector Pills */}
      <div className="mt-4">
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#7a8a7a]">
          1. Select Your Current User Mode (Adjusts Triage Flow &amp; Shift Filter)
        </p>
        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
          {(Object.keys(USER_OPERATING_MODES) as UserOperatingMode[]).map((modeKey) => {
            const mode = USER_OPERATING_MODES[modeKey];
            const isSelected = schedule.userMode === modeKey;
            return (
              <button
                key={modeKey}
                type="button"
                onClick={() => handleSelectUserMode(modeKey)}
                className={`flex flex-col justify-between rounded-xl border p-3 text-left transition ${
                  isSelected
                    ? "border-[#00FF41] bg-[#00FF41]/15 text-white"
                    : "border-[#1e2a1e] bg-[#090d09] text-[#9aab9a] hover:border-[#2e442e] hover:text-white"
                }`}
              >
                <div>
                  <span className="block text-[10px] font-bold uppercase text-[#00FF41]">
                    {mode.badge}
                  </span>
                  <span className="mt-1 block font-sans text-xs font-bold leading-snug text-white">
                    {mode.title}
                  </span>
                </div>
                <span className="mt-2 block text-[10px] text-[#7a8a7a]">
                  {isSelected ? "● ACTIVE MODE" : "Select Mode →"}
                </span>
              </button>
            );
          })}
        </div>
        <p className="mt-2 font-sans text-xs text-[#a8b8a8]">
          <strong className="text-[#00FF41]">Active Mode Impact:</strong> {activeMode.description}
        </p>
      </div>

      {/* 2. Treatment Schedule Preset Templates (Intensive 8-11 / 12-3 Split vs. IOP vs. GOP) */}
      <div className="mt-5 border-t border-[#1c2b1c] pt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#FFD046]">
            2. Treatment Schedule Template (1-Click Blockers)
          </p>
          <button
            type="button"
            onClick={() => setShowAddBlock((prev) => !prev)}
            className="rounded-lg border border-[#2a3a2a] bg-[#090d09] px-3 py-1.5 text-xs font-bold text-[#00FF41] hover:border-[#00FF41]"
          >
            {showAddBlock ? "Close Custom Block" : "+ Add PO / UA / Work Block"}
          </button>
        </div>

        <div className="mt-2.5 flex flex-wrap gap-2">
          {(Object.keys(TREATMENT_SCHEDULE_TEMPLATES) as TreatmentScheduleTemplateId[]).map(
            (tplKey) => {
              const tpl = TREATMENT_SCHEDULE_TEMPLATES[tplKey];
              const active = schedule.templateId === tplKey;
              return (
                <button
                  key={tplKey}
                  type="button"
                  onClick={() => handleSelectTemplate(tplKey)}
                  className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                    active
                      ? "border-[#FFD046] bg-[#FFD046]/15 text-[#FFD046]"
                      : "border-[#1e2a1e] bg-[#090d09] text-[#9aab9a] hover:text-white"
                  }`}
                >
                  {tpl.shortLabel} ({tpl.weeklyClinicalHours}h/wk)
                </button>
              );
            },
          )}
        </div>

        {/* Custom Block Adder Form */}
        {showAddBlock && (
          <form
            onSubmit={handleAddCustomBlock}
            className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-[#2a3a2a] bg-[#090d09] p-4 sm:grid-cols-4"
          >
            <input
              type="text"
              placeholder="Block label (e.g. PO Check-In, UA Drop)"
              value={customLabel}
              onChange={(e) => setCustomLabel(e.currentTarget.value)}
              className="rounded-lg border border-[#1e2a1e] bg-[#111811] px-3 py-2 font-sans text-xs text-white"
            />
            <select
              value={customKind}
              onChange={(e) =>
                setCustomKind(e.currentTarget.value as TreatmentTimeBlock["kind"])
              }
              className="rounded-lg border border-[#1e2a1e] bg-[#111811] px-3 py-2 text-xs text-white"
            >
              <option value="po_checkin">PO / Supervision Check-In</option>
              <option value="ua_window">UA Call-In / Drop Window</option>
              <option value="clinical_group">Extra Clinical / 1-on-1 Session</option>
              <option value="work_shift">Work Shift Block</option>
            </select>
            <div className="flex items-center gap-2">
              <select
                aria-label="Start time block"
                value={customStart}
                onChange={(e) => setCustomStart(e.currentTarget.value)}
                className="w-full rounded-lg border border-[#1e2a1e] bg-[#111811] px-2 py-2 font-mono text-xs text-[#00FF41]"
              >
                {FM_TIME_SLOTS.map((slot) => (
                  <option key={`start-${slot.value}`} value={slot.value}>
                    {slot.label}
                  </option>
                ))}
              </select>
              <span className="text-xs text-[#7a8a7a]">to</span>
              <select
                aria-label="End time block"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.currentTarget.value)}
                className="w-full rounded-lg border border-[#1e2a1e] bg-[#111811] px-2 py-2 font-mono text-xs text-[#00FF41]"
              >
                {FM_TIME_SLOTS.map((slot) => (
                  <option key={`end-${slot.value}`} value={slot.value}>
                    {slot.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-1.5">
              {DAYS_OF_WEEK.slice(0, 5).map((day) => {
                const on = customDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() =>
                      setCustomDays((prev) =>
                        prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day],
                      )
                    }
                    className={`rounded px-2 py-1 text-[10px] font-bold ${
                      on ? "bg-[#00FF41] text-[#050805]" : "bg-[#162016] text-[#8a9a8a]"
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
              <button
                type="submit"
                className="ml-auto rounded-lg bg-[#00FF41] px-3 py-2 text-xs font-black text-[#050805]"
              >
                Save
              </button>
            </div>
          </form>
        )}

        {/* Active Template Summary + Work Compatibility Banner */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-[#1e2a1e] bg-[#090d09] p-3.5">
            <span className="text-[10px] uppercase text-[#7a8a7a]">Active Schedule</span>
            <p className="mt-1 font-sans text-sm font-bold text-white">
              {activeTemplate.shortLabel}
            </p>
            <p className="mt-0.5 font-sans text-xs text-[#9aab9a]">
              {activeTemplate.weeklyClinicalHours} clinical hrs/wk locked
            </p>
          </div>
          <div className="rounded-xl border border-[#1e2a1e] bg-[#090d09] p-3.5 sm:col-span-2">
            <span className="text-[10px] uppercase text-[#00FF41]">
              Nikola Job Engine · Open Work-Shift Window
            </span>
            <p className="mt-1 font-sans text-sm font-bold text-[#00FF41]">
              {activeTemplate.workShiftCompatibility}
            </p>
            <p className="mt-0.5 font-sans text-xs text-[#9aab9a]">{activeTemplate.summary}</p>
          </div>
        </div>

        {/* Visual Time-Block List & Weekly Grid */}
        <div className="mt-4 space-y-2.5">
          {allBlocks.map((blk) => {
            const badgeStyle =
              blk.kind === "clinical_group"
                ? "border-[#FF5A7A]/40 bg-[#FF5A7A]/15 text-[#FF5A7A]"
                : blk.kind === "staff_report_break"
                  ? "border-[#FFD046]/40 bg-[#FFD046]/15 text-[#FFD046]"
                  : blk.kind === "ua_window"
                    ? "border-amber-400/40 bg-amber-400/15 text-amber-300"
                    : blk.kind === "po_checkin"
                      ? "border-purple-400/40 bg-purple-400/15 text-purple-300"
                      : "border-[#00FF41]/40 bg-[#00FF41]/15 text-[#00FF41]";

            return (
              <div
                key={blk.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-[#1e2a1e] bg-[#090d09] p-3.5 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded border px-2 py-0.5 text-[10px] font-bold uppercase ${badgeStyle}`}>
                      {blk.startTime} – {blk.endTime}
                    </span>
                    <span className="font-sans text-sm font-bold text-white">{blk.label}</span>
                  </div>
                  <p className="mt-1 font-sans text-xs text-[#8a9a8a]">{blk.notes}</p>
                </div>

                <div className="flex items-center gap-1.5">
                  {DAYS_OF_WEEK.map((day) => {
                    const activeDay = blk.days.includes(day);
                    return (
                      <span
                        key={day}
                        className={`rounded px-2 py-1 text-[10px] font-bold ${
                          activeDay
                            ? "border border-[#00FF41]/40 bg-[#00FF41]/15 text-[#00FF41]"
                            : "bg-[#121812] text-[#4a5a4a]"
                        }`}
                      >
                        {day}
                      </span>
                    );
                  })}
                  {blk.id.startsWith("custom-") && (
                    <button
                      type="button"
                      onClick={() =>
                        updateSchedule({
                          ...schedule,
                          customBlocks: schedule.customBlocks.filter((b) => b.id !== blk.id),
                        })
                      }
                      className="ml-2 text-xs text-red-400 hover:text-red-300"
                    >
                      ×
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
