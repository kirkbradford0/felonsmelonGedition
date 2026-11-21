"use client";

// FM Short Narrative Interview - three questions, one letter, Sparky voice.
// One question at a time, then a draft the person can edit, save on this
// device, recover, print, copy, or download.
//
// Privacy floor: the deterministic composer runs on the device and never
// leaves it. The optional AI polish is opt-in, requires an account, and is
// the only path that sends the two answers off the device.
import { useEffect, useState } from "react";
import {
  buildDeterministicDraft,
  buildDraftTitle,
  INTERVIEW_AUDIENCES,
  INTERVIEW_INPUT_LIMITS,
  validateInterviewInput,
  type InterviewAudience,
} from "../../lib/fm-short-interview";
import {
  buildSavedInterviewDraftId,
  MAX_SAVED_INTERVIEW_DRAFTS,
  parseSavedInterviewDrafts,
  removeSavedInterviewDraft,
  upsertSavedInterviewDraft,
  type SavedInterviewDraft,
} from "../../lib/fm-interview-drafts";
import {
  loadScopedStorageValue,
  saveScopedStorageValue,
} from "../../lib/fm-user-scope";
import {
  IMMEDIATE_ATTORNEY_TRIAGE_DIRECTIVE,
  SPARKY_OPEN_CASE_FLUSH_DOCTRINE,
  detectOpenCaseOrInvestigation,
  flushUnadjudicatedOpenCaseContent,
} from "../../lib/membrane-boundary";

const INTERVIEW_DRAFTS_STORAGE_KEY = "fm_short_interview_drafts_v1";
const INTERVIEW_STATE_STORAGE_KEY = "fm_short_interview_state_v1";

type Step = "who_for" | "why_here" | "what_they_know" | "drafted";

const STEP_ORDER: Step[] = ["who_for", "why_here", "what_they_know", "drafted"];

const STEP_LABELS: Record<Exclude<Step, "drafted">, string> = {
  who_for: "who it is for",
  why_here: "why you are here",
  what_they_know: "what they should know",
};

const GOLD_NOTICE_CLASSES =
  "rounded-2xl border border-[#FFD700]/25 bg-[#FFD700]/5 px-4 py-3 text-sm leading-6 text-[#FFD700]";
const FIELD_CLASSES =
  "w-full rounded-2xl border border-white/10 bg-black/40 px-4 py-3 text-base leading-6 text-white outline-none transition focus:border-[#00FF41]/60 focus-visible:ring-2 focus-visible:ring-[#00FF41]/40";
const SECONDARY_BUTTON =
  "rounded-xl border border-white/15 px-4 py-2 text-sm text-white/80 transition hover:border-white/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00FF41]/50";
const PRIMARY_BUTTON =
  "rounded-xl bg-[#00FF41] px-6 py-2 text-sm font-semibold text-black transition hover:bg-[#00FF41]/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00FF41]/60 disabled:cursor-not-allowed disabled:bg-white/15 disabled:text-white/45";

type PersistedState = {
  step: Step;
  audience: InterviewAudience | null;
  whyHere: string;
  whatTheyKnow: string;
  title: string;
  draft: string;
  source: string;
  activeDraftId: string | null;
  polishWithAI: boolean;
};

function readStorage(key: string): string | null {
  try {
    return loadScopedStorageValue(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string): boolean {
  try {
    saveScopedStorageValue(key, value);
    return true;
  } catch {
    return false;
  }
}

function dateLabel(iso: string) {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "saved draft";
  return parsed.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function ShortNarrativeInterview() {
  const [step, setStep] = useState<Step>("who_for");
  const [audience, setAudience] = useState<InterviewAudience | null>(null);
  const [whyHere, setWhyHere] = useState("");
  const [whatTheyKnow, setWhatTheyKnow] = useState("");
  const [title, setTitle] = useState("");
  const [draft, setDraft] = useState("");
  const [source, setSource] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [notice, setNotice] = useState("");
  const [generating, setGenerating] = useState(false);
  const [saveStatus, setSaveStatus] = useState("");
  const [savedDrafts, setSavedDrafts] = useState<SavedInterviewDraft[]>([]);
  const [activeDraftId, setActiveDraftId] = useState<string | null>(null);
  const [polishWithAI, setPolishWithAI] = useState(false);
  const [hasOpenCaseToggle, setHasOpenCaseToggle] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [pendingPrint, setPendingPrint] = useState(false);

  const stepIndex = STEP_ORDER.indexOf(step);

  // Restore this device's answers and saved list once, after hydration.
  useEffect(() => {
    setSavedDrafts(parseSavedInterviewDrafts(readStorage(INTERVIEW_DRAFTS_STORAGE_KEY)));

    const raw = readStorage(INTERVIEW_STATE_STORAGE_KEY);
    if (raw) {
      try {
        const saved = JSON.parse(raw) as Partial<PersistedState>;
        if (saved && typeof saved === "object") {
          if (saved.audience && INTERVIEW_AUDIENCES.some((option) => option.value === saved.audience)) {
            setAudience(saved.audience as InterviewAudience);
          }
          if (typeof saved.whyHere === "string") setWhyHere(saved.whyHere);
          if (typeof saved.whatTheyKnow === "string") setWhatTheyKnow(saved.whatTheyKnow);
          if (typeof saved.title === "string") setTitle(saved.title);
          if (typeof saved.draft === "string") setDraft(saved.draft);
          if (typeof saved.source === "string") setSource(saved.source);
          if (typeof saved.polishWithAI === "boolean") setPolishWithAI(saved.polishWithAI);
          if (typeof saved.activeDraftId === "string") setActiveDraftId(saved.activeDraftId);
          if (saved.step && STEP_ORDER.includes(saved.step) && typeof saved.draft === "string" && saved.draft) {
            setStep(saved.step);
            setNotice("Picked up where you left off on this device.");
          }
        }
      } catch {
        // A corrupt state blob must never block a fresh start.
      }
    }

    setHydrated(true);
  }, []);

  // Keep the in-progress answers (and the generated letter) on this device only.
  // Any open-case or unadjudicated investigation details are automatically flushed before persistence.
  useEffect(() => {
    if (!hydrated) return;
    const handle = window.setTimeout(() => {
      const safeWhy = flushUnadjudicatedOpenCaseContent(whyHere);
      const safeWhat = flushUnadjudicatedOpenCaseContent(whatTheyKnow);
      const safeDraft = flushUnadjudicatedOpenCaseContent(draft);
      const state: PersistedState = {
        step,
        audience,
        whyHere: hasOpenCaseToggle || safeWhy.flushed ? "" : whyHere,
        whatTheyKnow: hasOpenCaseToggle || safeWhat.flushed ? "" : whatTheyKnow,
        title,
        draft: hasOpenCaseToggle || safeDraft.flushed ? "" : draft,
        source,
        activeDraftId,
        polishWithAI,
      };
      writeStorage(INTERVIEW_STATE_STORAGE_KEY, JSON.stringify(state));
    }, 250);
    return () => window.clearTimeout(handle);
  }, [
    hydrated,
    step,
    audience,
    whyHere,
    whatTheyKnow,
    title,
    draft,
    source,
    activeDraftId,
    polishWithAI,
    hasOpenCaseToggle,
  ]);

  useEffect(() => {
    if (!pendingPrint || step !== "drafted") return;
    const handle = window.setTimeout(() => {
      window.print();
      setPendingPrint(false);
    }, 80);
    return () => window.clearTimeout(handle);
  }, [pendingPrint, step]);

  function goBack() {
    setErrors([]);
    setNotice("");
    if (step === "why_here") setStep("who_for");
    else if (step === "what_they_know") setStep("why_here");
    else if (step === "drafted") setStep("what_they_know");
  }

  function applyDraft(nextDraft: string, nextSource: string, nextTitle?: string) {
    setDraft(nextDraft);
    setSource(nextSource);
    setTitle(nextTitle || buildDraftTitle(audience ?? "parole"));
    setActiveDraftId(null);
    setStep("drafted");
    setSaveStatus("");
    setPendingPrint(false);
  }

  // Writes the current state without waiting for the debounce. Used right after
  // a save so a reload cannot come back thinking no saved draft is open.
  function persistStateNow(overrides: Partial<PersistedState> = {}) {
    const state: PersistedState = {
      step,
      audience,
      whyHere,
      whatTheyKnow,
      title,
      draft,
      source,
      activeDraftId,
      polishWithAI,
      ...overrides,
    };
    writeStorage(INTERVIEW_STATE_STORAGE_KEY, JSON.stringify(state));
  }

  async function generate() {
    if (generating) return;

    if (!audience) {
      setErrors(["Choose who the letter is for."]);
      setStep("who_for");
      return;
    }

    const local = validateInterviewInput({ audience, whyHere, whatTheyKnow });
    if (!local.ok) {
      setErrors(local.errors);
      return;
    }

    setErrors([]);
    setNotice("");
    setSaveStatus("");
    setGenerating(true);

    const input = { audience, whyHere, whatTheyKnow };

    // Device-only path: no network call at all.
    if (!polishWithAI) {
      applyDraft(buildDeterministicDraft(input), "deterministic");
      setGenerating(false);
      return;
    }

    try {
      const res = await fetch("/api/narrative/interview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });

      let data: {
        ok?: boolean;
        source?: string;
        title?: string;
        draft?: string;
        errors?: string[];
      } = {};
      try {
        data = (await res.json()) as typeof data;
      } catch {
        data = {};
      }

      if (!res.ok || !data.ok || !data.draft) {
        // Preserve the answers, still deliver the truthful local draft, and say
        // plainly why the polish did not happen.
        applyDraft(buildDeterministicDraft(input), "deterministic");
        if (res.status === 401) {
          setNotice(
            "AI polish needs a free account, so this letter was built from your answers word for word. Nothing was lost.",
          );
        } else if (res.status === 429) {
          setNotice(
            data.errors?.[0] ??
              "You have polished several drafts this hour. This one was built from your answers word for word.",
          );
        } else {
          setNotice(
            "AI polish was unavailable, so this letter was built from your answers word for word. Your answers are intact.",
          );
        }
        return;
      }

      applyDraft(data.draft, data.source === "llm" ? "llm" : "deterministic", data.title);
      if (data.source !== "llm") {
        setNotice("The wording pass was not used, so this is your answers word for word.");
      }
    } catch {
      // Network hiccup: the composer still works offline.
      applyDraft(buildDeterministicDraft(input), "deterministic-offline");
      setNotice(
        "You appear to be offline. This letter was built on your device from your answers word for word.",
      );
    } finally {
      setGenerating(false);
    }
  }

  function saveDraft() {
    if (!draft.trim()) {
      setSaveStatus("");
      setErrors(["There is no letter text to save yet."]);
      return;
    }

    const entry: SavedInterviewDraft = {
      id: activeDraftId ?? buildSavedInterviewDraftId(),
      title: title.trim() || buildDraftTitle(audience ?? "parole"),
      content: draft,
      source: source || "deterministic",
      savedAt: new Date().toISOString(),
      ...(audience ? { audience } : {}),
    };

    const result = upsertSavedInterviewDraft(savedDrafts, entry);
    const persisted = writeStorage(INTERVIEW_DRAFTS_STORAGE_KEY, JSON.stringify(result.list));

    if (!persisted) {
      setErrors([
        "This browser would not let the draft be saved. Your letter is still on screen — copy or download it so you do not lose it.",
      ]);
      return;
    }

    setSavedDrafts(result.list);
    setActiveDraftId(result.draft.id);
    persistStateNow({
      step: "drafted",
      title: entry.title,
      draft: entry.content,
      source: entry.source,
      activeDraftId: result.draft.id,
    });
    setErrors([]);
    setSaveStatus(
      activeDraftId ? "Changes saved on this device." : "Saved on this device. Find it under Saved drafts.",
    );
  }

  async function copyDraft() {
    if (typeof navigator === "undefined" || !navigator.clipboard) {
      setSaveStatus("Copy is unavailable in this browser. Download the .txt instead.");
      return;
    }
    try {
      await navigator.clipboard.writeText(draft);
      setSaveStatus("Copied to the clipboard.");
    } catch {
      setSaveStatus("Copy was blocked by the browser. Download the .txt instead.");
    }
  }

  function downloadDraft() {
    if (typeof window === "undefined" || typeof Blob === "undefined") return;
    try {
      const blob = new Blob([draft], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${(title || "letter").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.txt`;
      anchor.click();
      URL.revokeObjectURL(url);
      setSaveStatus("Downloaded as a .txt file.");
    } catch {
      setSaveStatus("The download could not start. Try Copy instead.");
    }
  }

  function printDraft() {
    setSaveStatus("");
    setPendingPrint(true);
  }

  function openSaved(entry: SavedInterviewDraft) {
    setTitle(entry.title);
    setDraft(entry.content);
    setSource(entry.source);
    setActiveDraftId(entry.id);
    if (entry.audience) setAudience(entry.audience);
    setStep("drafted");
    setErrors([]);
    setNotice("");
    setSaveStatus("");
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function printSaved(entry: SavedInterviewDraft) {
    openSaved(entry);
    setPendingPrint(true);
  }

  function deleteSaved(entry: SavedInterviewDraft) {
    if (typeof window !== "undefined" && !window.confirm(`Delete "${entry.title}" from this device?`)) {
      return;
    }
    const next = removeSavedInterviewDraft(savedDrafts, entry.id);
    writeStorage(INTERVIEW_DRAFTS_STORAGE_KEY, JSON.stringify(next));
    setSavedDrafts(next);
    if (activeDraftId === entry.id) setActiveDraftId(null);
    setSaveStatus("Draft deleted from this device.");
  }

  function restart() {
    if (
      typeof window !== "undefined" &&
      !window.confirm("Start over? Saved drafts stay on this device, but this letter will be cleared.")
    ) {
      return;
    }
    setStep("who_for");
    setAudience(null);
    setWhyHere("");
    setWhatTheyKnow("");
    setDraft("");
    setTitle("");
    setSource("");
    setActiveDraftId(null);
    setPolishWithAI(false);
    setErrors([]);
    setNotice("");
    setSaveStatus("");
    writeStorage(INTERVIEW_STATE_STORAGE_KEY, JSON.stringify({ step: "who_for" }));
  }

  const canProceed =
    step === "who_for"
      ? Boolean(audience)
      : step === "why_here"
        ? whyHere.trim().length > 0
        : whatTheyKnow.trim().length > 0;

  return (
    <section aria-label="Short narrative interview" className="flex flex-col gap-6">
      <ol className="flex flex-wrap list-none gap-x-4 gap-y-2 p-0 text-xs font-mono uppercase tracking-[0.2em] text-white/40 print:hidden">
        {(Object.keys(STEP_LABELS) as Array<Exclude<Step, "drafted">>).map((entry, index) => {
          const state = stepIndex > index ? "done" : stepIndex === index ? "current" : "todo";
          return (
            <li
              key={entry}
              aria-current={state === "current" ? "step" : undefined}
              className={state === "done" ? "text-[#00FF41]" : state === "current" ? "text-white/80" : ""}
            >
              {index + 1}. {STEP_LABELS[entry]}
            </li>
          );
        })}
      </ol>

      <p className={`${GOLD_NOTICE_CLASSES} print:hidden`}>
        Your answers are kept on this device so a refresh does not lose them. Nothing
        is posted or sent for you. AI polish is off by default; if you turn it on,
        your two answers are sent for wording only and nothing is stored.
      </p>

      <div className="rounded-2xl border border-[#00FF41]/30 bg-[#081208] px-4 py-3.5 text-xs leading-6 text-[#c8d4c8] print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#00FF41]">
            ⚡ Sparky Loaded Context · Open Cases &amp; Warrant-Safe Flush Rule
          </p>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-amber-400/40 bg-amber-400/10 px-2.5 py-1 text-[11px] font-semibold text-amber-200">
            <input
              type="checkbox"
              checked={hasOpenCaseToggle}
              onChange={(e) => setHasOpenCaseToggle(e.target.checked)}
              className="accent-amber-400"
            />
            Includes open charge, recent arrest, or uncharged incident
          </label>
        </div>
        <p className="mt-1">{SPARKY_OPEN_CASE_FLUSH_DOCTRINE}</p>
        {(hasOpenCaseToggle ||
          detectOpenCaseOrInvestigation(`${whyHere} ${whatTheyKnow}`).detected) && (
          <div className="mt-2 space-y-1.5 rounded-lg border border-amber-400/40 bg-amber-400/10 px-3 py-2 text-amber-200">
            <p className="font-semibold text-amber-300">
              Active open-case / investigation protection enabled: Unadjudicated details are
              auto-flushed from persistence and never saved to disk or server tables.
            </p>
            {hasOpenCaseToggle && (
              <p className="text-[11px] leading-5 text-white">
                {IMMEDIATE_ATTORNEY_TRIAGE_DIRECTIVE}
              </p>
            )}
          </div>
        )}
      </div>

      {step === "who_for" ? (
        <div className="flex flex-col gap-4">
          <h2 className="text-2xl font-semibold text-white">Who is this letter for?</h2>
          <p className="text-sm leading-6 text-white/55">
            Pick who will read it. The letter is shaped for them.
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {INTERVIEW_AUDIENCES.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={audience === option.value}
                onClick={() => {
                  setAudience(option.value);
                  setErrors([]);
                }}
                className={`rounded-2xl border px-4 py-4 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00FF41]/50 ${
                  audience === option.value
                    ? "border-[#00FF41] bg-[#00FF41]/10 text-white"
                    : "border-white/10 text-white/70 hover:border-white/30"
                }`}
              >
                <span className="block text-base font-semibold">{option.label}</span>
                <span className="mt-1 block text-xs text-white/45">{option.addressee}</span>
              </button>
            ))}
          </div>
          {!audience ? (
            <p className="text-xs text-white/40">Choose one to continue. You can change it later by going Back.</p>
          ) : null}
        </div>
      ) : null}

      {step === "why_here" ? (
        <div className="flex flex-col gap-3">
          <label htmlFor="fm-why-here" className="text-2xl font-semibold text-white">
            Why are you here?
          </label>
          <p className="text-sm leading-6 text-white/55">
            One or two sentences. Your reason for this letter, in your own words.
          </p>
          <textarea
            id="fm-why-here"
            value={whyHere}
            onChange={(event) => setWhyHere(event.target.value)}
            rows={4}
            maxLength={INTERVIEW_INPUT_LIMITS.whyHere}
            aria-describedby="fm-why-here-count"
            className={FIELD_CLASSES}
            placeholder="I am writing because ..."
            autoFocus
          />
          <p id="fm-why-here-count" className="text-right font-mono text-xs text-white/35">
            {whyHere.length}/{INTERVIEW_INPUT_LIMITS.whyHere}
          </p>
        </div>
      ) : null}

      {step === "what_they_know" ? (
        <div className="flex flex-col gap-3">
          <label htmlFor="fm-what-they-know" className="text-2xl font-semibold text-white">
            What do you want them to know?
          </label>
          <p className="text-sm leading-6 text-white/55">
            The facts you need in front of them. Only what is true today.
          </p>
          <textarea
            id="fm-what-they-know"
            value={whatTheyKnow}
            onChange={(event) => setWhatTheyKnow(event.target.value)}
            rows={6}
            maxLength={INTERVIEW_INPUT_LIMITS.whatTheyKnow}
            aria-describedby="fm-what-they-know-count"
            className={FIELD_CLASSES}
            placeholder="What matters in my file is ..."
            autoFocus
          />
          <p id="fm-what-they-know-count" className="text-right font-mono text-xs text-white/35">
            {whatTheyKnow.length}/{INTERVIEW_INPUT_LIMITS.whatTheyKnow}
          </p>
          <label className="mt-1 flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.02] px-4 py-3 text-sm leading-6 text-white/70">
            <input
              type="checkbox"
              checked={polishWithAI}
              onChange={(event) => setPolishWithAI(event.target.checked)}
              className="mt-1 h-4 w-4 accent-[#00FF41]"
            />
            <span>
              Polish the wording with AI (optional, off by default). It sends these two
              answers to Felons Melon&apos;s server and OpenAI for wording only; nothing is
              stored there. It needs a free account. Leaving it off builds the letter on
              this device.
            </span>
          </label>
        </div>
      ) : null}

      {step === "drafted" ? (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2 print:hidden">
            <h2 className="text-2xl font-semibold text-white">Your letter is drafted.</h2>
            <span className="font-mono text-xs text-white/40">
              {source === "llm" ? "AI-polished wording" : "Built from your answers word for word"}
            </span>
          </div>
          <p className="text-sm leading-6 text-white/55 print:hidden">
            Edit anything that does not sound like you. Save it to this device, print it,
            or send it yourself once it is ready. Nothing goes out automatically.
          </p>

          <label htmlFor="fm-letter-body" className="sr-only">
            Letter text
          </label>
          <textarea
            id="fm-letter-body"
            value={draft}
            onChange={(event) => {
              setDraft(event.target.value);
              if (saveStatus) setSaveStatus("");
            }}
            rows={18}
            spellCheck
            className={`${FIELD_CLASSES} font-mono text-sm print:hidden`}
          />

          {notice ? (
            <p className="rounded-2xl border border-[#FFD700]/25 bg-[#FFD700]/5 px-4 py-3 text-sm leading-6 text-[#FFD700] print:hidden" role="status">
              {notice}
            </p>
          ) : null}

          <div className="flex flex-wrap gap-3 print:hidden">
            <button type="button" onClick={saveDraft} className={PRIMARY_BUTTON}>
              {activeDraftId ? "Save changes" : "Save on this device"}
            </button>
            <button type="button" onClick={printDraft} className={SECONDARY_BUTTON}>
              Print
            </button>
            <button type="button" onClick={copyDraft} className={SECONDARY_BUTTON}>
              Copy
            </button>
            <button type="button" onClick={downloadDraft} className={SECONDARY_BUTTON}>
              Download .txt
            </button>
            <a
              href="/pricing"
              className="rounded-xl border border-[#FFD700]/40 bg-[#FFD700]/5 px-4 py-2 text-sm font-semibold text-[#FFD700] transition hover:bg-[#FFD700]/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD700]/50"
            >
              See plans
            </a>
            <button type="button" onClick={restart} className={SECONDARY_BUTTON}>
              Start over
            </button>
          </div>

          {/* Paper output: no controls, no chrome, wrapped text, sane breaks. */}
          <article className="fm-print-sheet hidden print:block" aria-hidden="true">
            <h1>{title || "Letter draft"}</h1>
            <pre>{draft}</pre>
            <p className="fm-print-footer">
              Prepared with Felons Melon. Reviewed and sent by the author.
            </p>
          </article>
        </div>
      ) : null}

      {errors.length > 0 ? (
        <ul
          role="alert"
          className="list-disc rounded-2xl border border-red-500/30 bg-red-500/5 px-4 py-3 pl-8 text-sm text-red-300 print:hidden"
        >
          {errors.map((error) => (
            <li key={error}>{error}</li>
          ))}
        </ul>
      ) : null}

      {saveStatus ? (
        <p className="text-sm text-[#00FF41]/80 print:hidden" role="status">
          {saveStatus}
        </p>
      ) : null}

      {step !== "drafted" ? (
        <div className="flex items-center gap-3 print:hidden">
          {stepIndex > 0 ? (
            <button
              type="button"
              onClick={goBack}
              className="rounded-xl border border-white/10 px-4 py-2 text-sm text-white/60 transition hover:border-white/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00FF41]/40"
            >
              Back
            </button>
          ) : null}
          {step === "who_for" ? (
            <button
              type="button"
              disabled={!canProceed}
              onClick={() => {
                if (canProceed) {
                  setErrors([]);
                  setNotice("");
                  setStep("why_here");
                }
              }}
              className={PRIMARY_BUTTON}
            >
              Next
            </button>
          ) : null}
          {step === "why_here" ? (
            <button
              type="button"
              disabled={!canProceed}
              onClick={() => {
                if (canProceed) {
                  setErrors([]);
                  setNotice("");
                  setStep("what_they_know");
                }
              }}
              className={PRIMARY_BUTTON}
            >
              Next
            </button>
          ) : null}
          {step === "what_they_know" ? (
            <button type="button" disabled={!canProceed || generating} onClick={generate} className={PRIMARY_BUTTON}>
              {generating ? "Drafting..." : polishWithAI ? "Build my letter" : "Build my letter on this device"}
            </button>
          ) : null}
        </div>
      ) : null}

      {generating ? (
        <p className="text-sm text-white/45 print:hidden" role="status">
          Drafting from your answers...
        </p>
      ) : null}

      <section aria-labelledby="fm-saved-drafts-heading" className="flex flex-col gap-3 print:hidden">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="fm-saved-drafts-heading" className="font-mono text-sm uppercase tracking-[0.2em] text-white/60">
            Saved on this device
          </h2>
          <span className="text-xs text-white/35">
            {savedDrafts.length}/{MAX_SAVED_INTERVIEW_DRAFTS}
          </span>
        </div>

        {savedDrafts.length === 0 ? (
          <p className="rounded-2xl border border-white/10 bg-white/[0.02] px-4 py-3 text-sm leading-6 text-white/50">
            Nothing saved yet. When you press Save, the letter is stored in this browser
            only — not in a member table and not on the site. It stays here for this device
            until you delete it.
          </p>
        ) : (
          <ul className="flex list-none flex-col gap-2 p-0">
            {savedDrafts.map((entry) => (
              <li
                key={entry.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.02] px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-white/85">{entry.title}</p>
                  <p className="mt-1 text-xs text-white/40">
                    {dateLabel(entry.savedAt)} · {entry.source === "llm" ? "AI-polished" : "from your answers"}
                    {entry.id === activeDraftId ? " · open now" : ""}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => openSaved(entry)}
                    className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-white/75 transition hover:border-white/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00FF41]/40"
                  >
                    Open
                  </button>
                  <button
                    type="button"
                    onClick={() => printSaved(entry)}
                    className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-white/75 transition hover:border-white/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00FF41]/40"
                  >
                    Print
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteSaved(entry)}
                    className="rounded-lg border border-red-500/25 px-3 py-1.5 text-xs text-red-300/85 transition hover:border-red-500/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/40"
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </section>
  );
}
