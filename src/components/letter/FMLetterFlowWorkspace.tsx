"use client";

/**
 * FM Letter Flow workspace - the free launch journey (no account required).
 *
 * Contract (launch prompt section A):
 * - Processing consent (required to generate) is separate from the optional
 *   marketing opt-in (never required, feeds /api/email-capture only when the
 *   person opts in).
 * - Anonymous drafts are session-only: the working draft lives in component
 *   state + sessionStorage and disappears when the tab closes. Explicit save
 *   flows are Copy, Download, or (if signed in) Save.
 * - The AI-assisted disclosure and the "not legal representation" notice are
 *   always visible around the draft. Nothing is ever submitted anywhere -
 *   the user exports the letter themselves.
 * - Draft text never enters analytics, URLs, or logs.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { LetterEvidenceLevel, LetterMilestone, LetterPurpose } from "../../lib/fm-letter-flow";
import { getSupabaseBrowserClient } from "../../lib/supabase";

const SESSION_DRAFT_KEY = "fm_letter_flow_session_v1";

const PURPOSES: Array<{ id: LetterPurpose; label: string; hint: string }> = [
  { id: "employer", label: "For an employer", hint: "Applying for a job or explaining a record screen" },
  { id: "landlord", label: "For a landlord", hint: "Renting a place or explaining an application" },
  { id: "letter-of-explanation", label: "Letter of explanation", hint: "Any reviewer who needs clear context" },
  { id: "case-manager", label: "For my case manager", hint: "Program staff, probation, or support team" },
  { id: "general", label: "General / personal statement", hint: "Setting the story straight, in your own words" },
];

const TONES: Array<{ id: "professional" | "professional-warm" | "formal" | "plainspoken"; label: string }> = [
  { id: "professional", label: "Professional" },
  { id: "professional-warm", label: "Professional but warm" },
  { id: "formal", label: "Formal" },
  { id: "plainspoken", label: "Plainspoken" },
];

const MILESTONE_CATEGORIES = ["work", "housing", "education", "recovery", "family", "community", "other"];

type SessionDraft = {
  purpose: LetterPurpose;
  recipient: string;
  situation: string;
  milestones: LetterMilestone[];
  requestedNextStep: string;
  tone: "professional" | "professional-warm" | "formal" | "plainspoken";
  editedText: string | null;
  savedAt: string;
};

export default function FMLetterFlowWorkspace() {
  const [purpose, setPurpose] = useState<LetterPurpose>("employer");
  const [recipient, setRecipient] = useState("");
  const [tone, setTone] = useState<"professional" | "professional-warm" | "formal" | "plainspoken">("professional");
  const [situation, setSituation] = useState("");
  const [requestedNextStep, setRequestedNextStep] = useState("");
  const [supportSystem, setSupportSystem] = useState("");
  const [milestones, setMilestones] = useState<LetterMilestone[]>([]);
  const [dateInputs, setDateInputs] = useState<string[]>([]);
  const [processingConsent, setProcessingConsent] = useState(false);
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  const [marketingEmail, setMarketingEmail] = useState("");
  const [draftText, setDraftText] = useState<string | null>(null);
  const [missingItems, setMissingItems] = useState<string[]>([]);
  const [editedText, setEditedText] = useState("");
  const [status, setStatus] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);
  const [saveStatus, setSaveStatus] = useState("");
  const restoredRef = useRef(false);

  // Session-only restore: the working draft survives a reload, not a tab close.
  useEffect(() => {
    if (restoredRef.current) {
      return;
    }
    restoredRef.current = true;
    try {
      const raw = window.sessionStorage.getItem(SESSION_DRAFT_KEY);
      if (!raw) {
        return;
      }
      const saved = JSON.parse(raw) as SessionDraft;
      setPurpose(saved.purpose ?? "employer");
      setRecipient(saved.recipient ?? "");
      setSituation(saved.situation ?? "");
      setRequestedNextStep(saved.requestedNextStep ?? "");
      setTone(saved.tone ?? "professional");
      setMilestones(saved.milestones ?? []);
      setDateInputs((saved.milestones ?? []).map((milestone) => milestone.date ?? ""));
      if (saved.editedText) {
        setDraftText(saved.editedText);
        setEditedText(saved.editedText);
      }
    } catch {
      // No stored draft - start fresh silently.
    }
  }, []);

  const persistSession = useCallback(
    (edited: string | null) => {
      try {
        const snapshot: SessionDraft = {
          purpose,
          recipient,
          situation,
          milestones: milestones.map((milestone, index) => ({
            ...milestone,
            date: dateInputs[index] ?? milestone.date,
          })),
          requestedNextStep,
          tone,
          editedText: edited,
          savedAt: new Date().toISOString(),
        };
        window.sessionStorage.setItem(SESSION_DRAFT_KEY, JSON.stringify(snapshot));
      } catch {
        // Session storage unavailable - the draft simply lives in state.
      }
    },
    [purpose, recipient, situation, milestones, dateInputs, requestedNextStep, tone],
  );

  const canGenerate = useMemo(
    () => situation.trim().length >= 20 && processingConsent,
    [situation, processingConsent],
  );

  const milestonesPayload = () =>
    milestones.map((milestone, index) => ({
      ...milestone,
      date: dateInputs[index] ?? milestone.date,
    }));

  async function generate() {
    setErrors([]);
    setStatus("");

    if (!processingConsent) {
      setErrors(["To generate a draft, first confirm how your words are used."]);
      return;
    }

    persistSession(null);

    setStatus("Writing your draft...");
    try {
      const response = await fetch("/api/letter/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          purpose,
          recipient,
          situation,
          requestedNextStep,
          tone,
          supportSystem,
          milestones: milestonesPayload(),
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) {
        setErrors(
          Array.isArray(data.errors) && data.errors.length
            ? data.errors
            : ["Could not generate a draft right now. Try again in a minute."],
        );
        setStatus("");
        return;
      }
      setDraftText(data.draft.text as string);
      setMissingItems(Array.isArray(data.draft.missingItems) ? data.draft.missingItems : []);
      setEditedText(data.draft.text as string);
      setSaveStatus("");
      setStatus("Draft ready - edit anything you want changed. It only uses YOUR words.");
    } catch {
      setErrors(["Could not reach the draft service. Check your connection and try again."]);
      setStatus("");
    }
  }

  function download() {
    if (!editedText) {
      return;
    }
    const blob = new Blob([editedText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `felons-melon-letter-${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  async function copyText() {
    if (!editedText) {
      return;
    }
    try {
      await navigator.clipboard.writeText(editedText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setErrors(["Copy is blocked in this browser - use Download instead."]);
    }
  }

  async function saveForSignedIn() {
    if (!editedText) {
      return;
    }
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setSaveStatus("Saving online is not configured on this site yet - use Copy or Download.");
      return;
    }
    try {
      const { data } = await supabase.auth.getSession();
      const accessToken = data?.session?.access_token ?? "";
      if (!accessToken) {
        setSaveStatus("Sign in to keep saved copies here - meanwhile the draft stays in this tab, and Copy/Download work any time.");
        return;
      }
      const response = await fetch("/api/letter/save", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          purpose,
          recipient,
          draftText: editedText,
          milestones: milestonesPayload(),
        }),
      });
      const result = await response.json();
      if (response.ok && result.ok) {
        setSaveStatus("Saved to your account (only you can see it - you can delete it anytime).");
      } else {
        setSaveStatus(result.error ?? "Could not save right now.");
      }
    } catch {
      setSaveStatus("Could not save right now.");
    }
  }

  async function optInMarketing() {
    // Optional, separate from processing consent. Only sent when the person
    // explicitly opted in AND provided an email.
    if (!marketingOptIn || !marketingEmail.trim()) {
      return;
    }
    try {
      await fetch("/api/email-capture", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: marketingEmail.trim(), source: "letter-flow" }),
      });
    } catch {
      // Opt-in is optional; never let it break the letter flow.
    }
  }

  const wordCount = editedText.trim() ? editedText.trim().split(/\s+/).length : 0;

  return (
    <div className="grid gap-6">
      {/* Step 1 */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-bold text-slate-900">1. Who is this letter for?</h2>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {PURPOSES.map((option) => (
            <label
              key={option.id}
              className={`flex cursor-pointer flex-col rounded-2xl border p-4 text-sm transition ${
                purpose === option.id
                  ? "border-emerald-600 bg-emerald-50"
                  : "border-slate-200 hover:border-slate-300"
              }`}
            >
              <span className="flex items-center gap-2 font-semibold text-slate-900">
                <input
                  type="radio"
                  name="letter-purpose"
                  className="accent-emerald-600"
                  checked={purpose === option.id}
                  onChange={() => setPurpose(option.id)}
                />
                {option.label}
              </span>
              <span className="mt-1 pl-6 text-slate-500">{option.hint}</span>
            </label>
          ))}
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="grid gap-1 text-sm">
            <span className="font-semibold text-slate-700">Recipient name (optional)</span>
            <input
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              placeholder="e.g. Ms. Alvarez - or leave blank for To Whom It May Concern"
              maxLength={120}
              value={recipient}
              onChange={(event) => setRecipient(event.target.value)}
            />
          </label>
          <label className="grid gap-1 text-sm">
            <span className="font-semibold text-slate-700">Tone</span>
            <select
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              value={tone}
              onChange={(event) => setTone(event.target.value as typeof tone)}
            >
              {TONES.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      {/* Step 2 */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-bold text-slate-900">2. What do you want them to understand?</h2>
        <p className="mt-1 text-sm text-slate-500">
          Rough notes are fine. The draft only uses your own words - nothing is added. No case numbers, medical details, or ID needed.
        </p>
        <textarea
          className="mt-3 min-h-[140px] w-full rounded-2xl border border-slate-300 px-4 py-3 text-sm"
          placeholder="In your own words: what happened, where you are now, and what is going well. Skip anything you are not comfortable sharing."
          maxLength={6000}
          value={situation}
          onChange={(event) => setSituation(event.target.value)}
        />
        <p className="mt-1 text-xs text-slate-400">{situation.length}/6000</p>

        <div className="mt-5 grid gap-2">
          <span className="text-sm font-semibold text-slate-700">Progress or milestones (optional - up to 12)</span>
          {milestones.map((milestone, index) => (
            <div key={`milestone-${index}`} className="grid gap-2 rounded-2xl border border-slate-200 p-3 sm:grid-cols-[140px_1fr_1fr_auto]">
              <input
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                placeholder="when (optional)"
                maxLength={40}
                value={dateInputs[index] ?? ""}
                onChange={(event) => {
                  const next = [...dateInputs];
                  next[index] = event.target.value;
                  setDateInputs(next);
                }}
              />
              <select
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                value={milestone.category}
                onChange={(event) => {
                  const next = [...milestones];
                  next[index] = { ...milestone, category: event.target.value };
                  setMilestones(next);
                }}
              >
                {MILESTONE_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
              <input
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                placeholder="what happened - keep it concrete"
                maxLength={400}
                value={milestone.description}
                onChange={(event) => {
                  const next = [...milestones];
                  next[index] = { ...milestone, description: event.target.value };
                  setMilestones(next);
                }}
              />
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <select
                  className="rounded-xl border border-slate-300 px-2 py-2 text-xs"
                  value={milestone.evidence}
                  onChange={(event) => {
                    const next = [...milestones];
                    next[index] = { ...milestone, evidence: event.target.value as LetterEvidenceLevel };
                    setMilestones(next);
                  }}
                >
                  <option value="self-reported">my own account</option>
                  <option value="document-supplied">documented</option>
                </select>
                <button
                  type="button"
                  className="text-slate-400 underline hover:text-red-600"
                  onClick={() => {
                    setMilestones(milestones.filter((_, i) => i !== index));
                    setDateInputs(dateInputs.filter((_, i) => i !== index));
                  }}
                >
                  remove
                </button>
              </div>
            </div>
          ))}
          {milestones.length < 12 && (
            <button
              type="button"
              className="w-fit rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-emerald-500 hover:text-emerald-700"
              onClick={() => {
                setMilestones([
                  ...milestones,
                  { date: "", category: "work", description: "", evidence: "self-reported" },
                ]);
                setDateInputs([...dateInputs, ""]);
              }}
            >
              + Add a milestone
            </button>
          )}
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="grid gap-1 text-sm">
            <span className="font-semibold text-slate-700">What are you asking for?</span>
            <textarea
              className="min-h-[60px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
              placeholder="e.g. an interview, a second look at my application, program acceptance"
              maxLength={400}
              value={requestedNextStep}
              onChange={(event) => setRequestedNextStep(event.target.value)}
            />
          </label>
          <label className="grid gap-1 text-sm">
            <span className="font-semibold text-slate-700">Support system (optional)</span>
            <textarea
              className="min-h-[60px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
              placeholder="who or what keeps you steady - a program, family, a mentor, a routine"
              maxLength={300}
              value={supportSystem}
              onChange={(event) => setSupportSystem(event.target.value)}
            />
          </label>
        </div>
      </section>

      {/* Consent - processing vs marketing kept separate by design */}
      <section className="rounded-3xl border border-slate-200 bg-slate-50 p-6">
        <label className="flex items-start gap-3 text-sm text-slate-700">
          <input
            type="checkbox"
            className="mt-1 accent-emerald-600"
            checked={processingConsent}
            onChange={(event) => setProcessingConsent(event.target.checked)}
          />
          <span>
            <strong>Processing consent (required to generate):</strong> I understand that what I typed is sent once
            to generate this draft, the draft stays in this browser tab only (nothing is stored on the server for
            unsigned visitors), the tool is <strong>not legal advice or representation</strong>, and the draft is
            AI-assisted - it only rearranges the words I gave it.
          </span>
        </label>
        <div className="mt-4 border-t border-slate-200 pt-4">
          <label className="flex flex-wrap items-center gap-3 text-sm text-slate-600">
            <span className="font-semibold text-slate-700">Separate and optional:</span>
            <input
              type="checkbox"
              className="accent-emerald-600"
              checked={marketingOptIn}
              onChange={(event) => setMarketingOptIn(event.target.checked)}
            />
            <span>Email me tools, tips, and updates from Felon&apos;s Melon</span>
            <input
              type="email"
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              placeholder="you@example.com"
              value={marketingEmail}
              onChange={(event) => setMarketingEmail(event.target.value)}
              onBlur={optInMarketing}
            />
          </label>
        </div>
        <button
          type="button"
          disabled={!canGenerate}
          className={`mt-5 rounded-2xl px-6 py-3 text-sm font-bold uppercase tracking-[0.1em] transition ${
            canGenerate
              ? "bg-emerald-600 text-white hover:bg-emerald-500"
              : "cursor-not-allowed bg-slate-200 text-slate-400"
          }`}
          onClick={generate}
        >
          {draftText ? "Regenerate draft" : "Generate my draft"}
        </button>
        {status ? <p className="mt-3 text-sm text-slate-600">{status}</p> : null}
        {errors.length ? (
          <ul className="mt-3 grid gap-1 text-sm text-red-600">
            {errors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        ) : null}
      </section>

      {/* Step 3 - draft */}
      {draftText ? (
        <section className="rounded-3xl border-2 border-emerald-600/30 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-slate-900">3. Your draft - review and edit</h2>
            <div className="flex gap-2 text-xs text-slate-500">
              <span>{wordCount} words</span>
            </div>
          </div>

          {missingItems.length ? (
            <div className="mt-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
              <p className="font-semibold">Missing or unverified - fix before sending:</p>
              <ul className="mt-2 list-inside list-disc">
                {missingItems.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ) : null}

          <textarea
            className="mt-4 min-h-[320px] w-full rounded-2xl border border-slate-300 px-4 py-3 font-mono text-sm leading-6"
            value={editedText}
            onChange={(event) => {
              setEditedText(event.target.value);
              persistSession(event.target.value);
            }}
          />

          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              className="rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-500"
              onClick={copyText}
            >
              {copied ? "Copied!" : "Copy letter"}
            </button>
            <button
              type="button"
              className="rounded-2xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 hover:border-emerald-500"
              onClick={download}
            >
              Download (.txt)
            </button>
            <button
              type="button"
              className="rounded-2xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 hover:border-emerald-500"
              onClick={saveForSignedIn}
            >
              Save online
            </button>
            {saveStatus ? <p className="w-full text-sm text-slate-600">{saveStatus}</p> : null}
          </div>

          <p className="mt-4 rounded-2xl bg-slate-50 p-4 text-xs leading-5 text-slate-500">
            <strong>How this was made:</strong> AI-assisted, deterministic draft built only from what you entered in
            this form - the tool does not add achievements, dates, or promises you did not write. Your words, your
            review, your send. Felon&apos;s Melon is not a lawyer and this is not legal representation. You choose
            whether and where to send it - nothing is submitted for you.
          </p>
        </section>
      ) : null}
    </div>
  );
}