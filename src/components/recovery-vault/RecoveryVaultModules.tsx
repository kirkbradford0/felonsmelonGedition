"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { RECOVERY_MODULES } from "../../lib/recovery-vault/catalog";
import type { RecoveryModule } from "../../lib/recovery-vault/types";
import { getRecoveryVaultAuthHeaders } from "../../lib/recovery-vault/client-api";
import { FMMetaPill, FMPanel, FMPanelHeader } from "../fm/FMProductPrimitives";
import DoubleBarrelBehaviorChain from "./DoubleBarrelBehaviorChain";

type ModuleProgressRow = {
  module_id: string;
  lesson_id: string;
  status: "not_started" | "in_progress" | "completed";
  reflection: string | null;
  checkpoint: Record<string, unknown>;
  streak_count: number;
};

type LoadState = "loading" | "ready" | "error";

export default function RecoveryVaultModules() {
  const [state, setState] = useState<LoadState>("loading");
  const [error, setError] = useState("");
  const [modules, setModules] = useState<RecoveryModule[]>([]);
  const [progress, setProgress] = useState<ModuleProgressRow[]>([]);
  const [selectedModuleId, setSelectedModuleId] = useState("");
  const [selectedLessonId, setSelectedLessonId] = useState("");
  const [reflection, setReflection] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  const load = async () => {
    setState("loading");
    setError("");

    try {
      const headers = await getRecoveryVaultAuthHeaders();
      const response = await fetch("/api/recovery-vault/modules", {
        headers,
        cache: "no-store",
      });
      const payload = (await response.json()) as {
        ok?: boolean;
        error?: string;
        modules?: RecoveryModule[];
        progress?: ModuleProgressRow[];
      };

      if (!response.ok || !payload.ok) {
        throw new Error(payload.error || "Could not load modules.");
      }

      const loadedModules = payload.modules ?? [];
      const firstModule = selectedModuleId || loadedModules[0]?.id || "";
      const firstLesson =
        selectedLessonId ||
        loadedModules.find((module) => module.id === firstModule)?.lessons[0]?.id ||
        "";

      setModules(loadedModules);
      setProgress(payload.progress ?? []);
      setSelectedModuleId(firstModule);
      setSelectedLessonId(firstLesson);
      setState("ready");
    } catch (issue) {
      setState("error");
      setError(issue instanceof Error ? issue.message : "Could not load modules.");
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const selectedModule = useMemo(
    () => modules.find((module) => module.id === selectedModuleId) ?? null,
    [modules, selectedModuleId],
  );

  const selectedLesson = useMemo(
    () => selectedModule?.lessons.find((lesson) => lesson.id === selectedLessonId) ?? null,
    [selectedModule, selectedLessonId],
  );

  const progressMap = useMemo(() => {
    const map = new Map<string, ModuleProgressRow>();
    progress.forEach((item) => {
      map.set(`${item.module_id}:${item.lesson_id}`, item);
    });
    return map;
  }, [progress]);

  const moduleCompletion = (module: RecoveryModule) => {
    const total = module.lessons.length;
    const done = module.lessons.filter((lesson) => {
      const row = progressMap.get(`${module.id}:${lesson.id}`);
      return row?.status === "completed";
    }).length;

    return {
      total,
      done,
      pct: total ? Math.round((done / total) * 100) : 0,
    };
  };

  const updateProgress = async (status: "not_started" | "in_progress" | "completed") => {
    if (!selectedModule || !selectedLesson) {
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const headers = await getRecoveryVaultAuthHeaders();
      const response = await fetch("/api/recovery-vault/modules", {
        method: "POST",
        headers,
        body: JSON.stringify({
          action: "update_progress",
          moduleId: selectedModule.id,
          lessonId: selectedLesson.id,
          status,
          checkpoint: {
            updatedAt: new Date().toISOString(),
            reflectionLength: reflection.trim().length,
          },
          reflection: reflection.trim(),
          reflectionVisibility: "private",
        }),
      });
      const payload = (await response.json()) as { ok?: boolean; error?: string };

      if (!response.ok || !payload.ok) {
        throw new Error(payload.error || "Could not update progress.");
      }

      setNotice(
        status === "completed"
          ? "Lesson completed and saved."
          : status === "in_progress"
            ? "Lesson progress saved."
            : "Lesson reset to not started.",
      );
      await load();
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Could not update lesson progress.");
    } finally {
      setSaving(false);
    }
  };

  if (state === "loading") {
    return (
      <div className="grid gap-6">
        <DoubleBarrelBehaviorChain />
        <FMPanel className="grid min-h-[160px] place-items-center p-6">
          <div className="flex items-center gap-3 text-xs text-slate-400">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-amber-300 border-t-transparent" />
            <span>Checking optional cloud module progress sync...</span>
          </div>
        </FMPanel>
      </div>
    );
  }

  if (state === "error") {
    return (
      <div className="grid gap-6">
        <DoubleBarrelBehaviorChain />

        <FMPanel className="p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-white">
                Local Double-Barrel Psychology Studio active on this device
              </p>
              <p className="mt-1 text-xs text-slate-300">
                Sign in anytime to save lesson reflections and streaks to your cloud account.
              </p>
            </div>
            <Link
              href="/login?next=%2Frecovery-vault%2Fmodules"
              className="rounded-lg bg-amber-300 px-3.5 py-2 text-xs font-black uppercase tracking-wider text-black"
            >
              Sign in to Sync Lessons →
            </Link>
          </div>
        </FMPanel>

        <div className="grid gap-3 md:grid-cols-2">
          {RECOVERY_MODULES.map((mod) => (
            <FMPanel className="p-4" key={mod.id}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-[0.16em] text-amber-300">
                  {mod.track}
                </span>
                <FMMetaPill tone="teal">{mod.lessons.length} lessons</FMMetaPill>
              </div>
              <p className="mt-2 text-base font-black text-white">{mod.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">{mod.summary}</p>
              <p className="mt-2 text-[11px] font-semibold text-emerald-300">
                Milestone: {mod.milestone}
              </p>
            </FMPanel>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-6">
      <DoubleBarrelBehaviorChain />
      <div className="grid gap-4 xl:grid-cols-[0.9fr_1.1fr]">
        <FMPanel>
          <FMPanelHeader
            eyebrow="Guided Modules"
            title="Structured recovery coursework"
            description="Educational lessons, checkpoints, worksheet integration, and milestone tracking."
          />
          <div className="grid gap-3 p-4">
            {modules.map((module) => {
              const stats = moduleCompletion(module);
              const active = module.id === selectedModuleId;
              return (
                <button
                  className={`rounded-lg border p-3 text-left transition ${
                    active
                      ? "border-amber-300/50 bg-amber-300/10"
                      : "border-white/10 bg-black/20 hover:border-white/25"
                  }`}
                  key={module.id}
                  onClick={() => {
                    setSelectedModuleId(module.id);
                    setSelectedLessonId(module.lessons[0]?.id ?? "");
                    setReflection("");
                  }}
                  type="button"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-white">{module.title}</p>
                    <FMMetaPill tone={stats.pct >= 80 ? "green" : stats.pct >= 40 ? "yellow" : "teal"}>
                      {stats.done}/{stats.total}
                    </FMMetaPill>
                  </div>
                  <p className="mt-2 text-xs text-slate-400">{module.summary}</p>
                  <div className="mt-3 h-1.5 rounded bg-white/10">
                    <div
                      className="h-full rounded bg-emerald-300"
                      style={{ width: `${stats.pct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </FMPanel>

        <FMPanel>
          <FMPanelHeader
            eyebrow="Lesson Player"
            title={selectedLesson ? selectedLesson.title : "Select a lesson"}
            description="Video/audio placeholders included for future media delivery. Save progress as you work."
            right={<FMMetaPill tone="violet">Continue where you left off</FMMetaPill>}
          />
          {selectedModule && selectedLesson ? (
            <div className="grid gap-3 p-4">
              <div className="rounded-lg border border-white/10 bg-black/20 p-3">
                <p className="text-xs uppercase tracking-[0.16em] text-slate-400">{selectedModule.title}</p>
                <p className="mt-2 text-sm text-slate-200">{selectedLesson.summary}</p>
                <p className="mt-2 text-xs text-slate-400">Runtime: {selectedLesson.runtimeMinutes} min</p>
              </div>

              <div className="rounded-lg border border-white/10 bg-black/20 p-3">
                <p className="text-xs uppercase tracking-[0.16em] text-slate-400">Lesson sequence</p>
                <div className="mt-2 grid gap-2">
                  {selectedModule.lessons.map((lesson) => {
                    const row = progressMap.get(`${selectedModule.id}:${lesson.id}`);
                    const active = selectedLessonId === lesson.id;
                    return (
                      <button
                        className={`rounded border px-3 py-2 text-left text-sm ${
                          active
                            ? "border-amber-300/50 bg-amber-300/10 text-white"
                            : "border-white/10 bg-black/20 text-slate-300"
                        }`}
                        key={lesson.id}
                        onClick={() => {
                          setSelectedLessonId(lesson.id);
                          setReflection(row?.reflection ?? "");
                        }}
                        type="button"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span>{lesson.title}</span>
                          <FMMetaPill tone={row?.status === "completed" ? "green" : row?.status === "in_progress" ? "teal" : "neutral"}>
                            {row?.status ?? "not_started"}
                          </FMMetaPill>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-2">
                <p className="text-xs uppercase tracking-[0.16em] text-slate-400">AI-guided reflection</p>
                <textarea
                  className="min-h-28 rounded-lg border border-white/15 bg-black/25 px-3 py-2 text-sm text-white outline-none"
                  onChange={(event) => setReflection(event.currentTarget.value)}
                  placeholder="What changed in your thinking after this lesson?"
                  value={reflection}
                />
              </div>

              {notice ? <p className="text-sm text-emerald-200">{notice}</p> : null}
              {error ? <p className="text-sm text-red-200">{error}</p> : null}

              <div className="flex flex-wrap gap-2">
                <button
                  className="rounded-lg border border-white/20 px-4 py-2 text-sm font-semibold"
                  disabled={saving}
                  onClick={() => {
                    void updateProgress("in_progress");
                  }}
                  type="button"
                >
                  Save in progress
                </button>
                <button
                  className="rounded-lg bg-emerald-300 px-4 py-2 text-sm font-black text-black"
                  disabled={saving}
                  onClick={() => {
                    void updateProgress("completed");
                  }}
                  type="button"
                >
                  Mark complete
                </button>
                <button
                  className="rounded-lg border border-white/20 px-4 py-2 text-sm font-semibold"
                  disabled={saving}
                  onClick={() => {
                    void updateProgress("not_started");
                  }}
                  type="button"
                >
                  Reset lesson
                </button>
              </div>
            </div>
          ) : (
            <div className="p-4 text-sm text-slate-400">Select a module lesson.</div>
          )}
        </FMPanel>
      </div>
    </div>
  );
}
