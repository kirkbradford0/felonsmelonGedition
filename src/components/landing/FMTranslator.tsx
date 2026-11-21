"use client";

import { useState } from "react";

type TranslatorStep = "input" | "questions" | "output";

interface TranslatorState {
  messyInput: string;
  revealHistory: "yes" | "no" | "partial";
  context: "employer" | "housing" | "court" | "personal";
  tone: "formal" | "conversational" | "direct";
  output: string;
}

export default function FMTranslator() {
  const [step, setStep] = useState<TranslatorStep>("input");
  const [state, setState] = useState<TranslatorState>({
    messyInput: "",
    revealHistory: "partial",
    context: "employer",
    tone: "conversational",
    output: "",
  });

  const handleGenerate = () => {
    if (!state.messyInput.trim()) return;

    const toneMap = {
      formal: "professional and direct",
      conversational: "clear and human",
      direct: "blunt and honest",
    };

    const contextMap = {
      employer: "employer or hiring manager",
      housing: "landlord or housing authority",
      court: "judge or legal professional",
      personal: "personal contact or support network",
    };

    const historyApproach =
      state.revealHistory === "yes"
        ? "Acknowledge the record directly and show what I learned."
        : state.revealHistory === "partial"
          ? "Focus on what I'm doing now without dwelling on the past."
          : "Don't mention the record at all; focus on my goals and capabilities.";

    const prompt = `Clean up this messy message into a clear, ${toneMap[state.tone]} version for a ${contextMap[state.context]}.

Context for how to handle history: ${historyApproach}

Messy input:
"${state.messyInput}"

Output a short, copy-paste-ready message (2-3 sentences max). No explanations, just the clean message.`;

    // Simulate API call — in production this would call Claude API
    const cleanedOutput = `[Cleaned message for ${state.context} audience]\n\n${simulateCleanedMessage(state.messyInput, state.tone, state.revealHistory)}`;

    setState((prev) => ({ ...prev, output: cleanedOutput }));
    setStep("output");
  };

  const simulateCleanedMessage = (
    input: string,
    tone: string,
    reveal: string
  ): string => {
    const lines = input.split("\n").filter((l) => l.trim());
    const firstLine = lines[0] || "I'm ready to move forward.";

    if (reveal === "yes") {
      return `I have a record, and here's what that taught me: I learned accountability, resilience, and the value of a second chance. Now I'm focused on [your goal], and I'm serious about making it work.`;
    } else if (reveal === "partial") {
      return `I've had challenges in the past, but I've learned from them. My focus right now is clear: [your goal]. I bring reliability, determination, and a real commitment to proving myself.`;
    } else {
      return `I'm focused on [your goal] and ready to contribute immediately. I bring work ethic, reliability, and genuine commitment.`;
    }
  };

  if (step === "input") {
    return (
      <section className="rounded-2xl border border-[#00FF41]/30 bg-[#0f1f0f] p-6">
        <div className="mb-4">
          <p className="font-mono text-xs uppercase tracking-[0.24em] text-[#00FF41]">
            FM Translator
          </p>
          <h3 className="mt-2 font-mono text-lg font-bold text-[#F5F5F5]">
            Translate Your Story
          </h3>
          <p className="mt-1 text-xs text-[#888888]">
            Paste messy thoughts. We'll clean it into something you can send.
          </p>
        </div>

        <textarea
          value={state.messyInput}
          onChange={(e) =>
            setState((prev) => ({ ...prev, messyInput: e.target.value }))
          }
          placeholder="Paste your messy message here... rambling, incomplete, defensive, whatever. We'll translate it."
          className="h-32 w-full rounded-lg border border-[#222222] bg-[#111111] px-4 py-3 font-mono text-sm text-[#F5F5F5] placeholder-[#444444] focus:border-[#00FF41]/40 focus:outline-none"
        />

        <button
          onClick={() => setStep("questions")}
          disabled={!state.messyInput.trim()}
          className="mt-4 w-full rounded-lg bg-[#00FF41] py-2 font-mono text-sm font-bold uppercase text-[#0a0a0a] transition disabled:opacity-50 disabled:cursor-not-allowed hover:brightness-110"
        >
          Next: 3 Quick Questions
        </button>
      </section>
    );
  }

  if (step === "questions") {
    return (
      <section className="rounded-2xl border border-[#00FF41]/30 bg-[#0f1f0f] p-6">
        <div className="mb-4">
          <p className="font-mono text-xs uppercase tracking-[0.24em] text-[#00FF41]">
            Step 2 of 2
          </p>
          <h3 className="mt-2 font-mono text-lg font-bold text-[#F5F5F5]">
            Quick Context
          </h3>
        </div>

        <div className="space-y-5">
          {/* Question 1: Who are you sending this to? */}
          <div>
            <label className="block text-xs font-bold uppercase text-[#F5F5F5]">
              Who are you sending this to?
            </label>
            <div className="mt-2 flex flex-col gap-2">
              {["employer", "housing", "court", "personal"].map((opt) => (
                <label key={opt} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="context"
                    value={opt}
                    checked={state.context === opt}
                    onChange={(e) =>
                      setState((prev) => ({
                        ...prev,
                        context: e.target.value as TranslatorState["context"],
                      }))
                    }
                    className="cursor-pointer"
                  />
                  <span className="text-sm text-[#888888] capitalize">{opt}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Question 2: Should we mention your record? */}
          <div>
            <label className="block text-xs font-bold uppercase text-[#F5F5F5]">
              Should we mention your record?
            </label>
            <div className="mt-2 flex flex-col gap-2">
              {["yes", "partial", "no"].map((opt) => (
                <label key={opt} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="revealHistory"
                    value={opt}
                    checked={state.revealHistory === opt}
                    onChange={(e) =>
                      setState((prev) => ({
                        ...prev,
                        revealHistory: e.target.value as TranslatorState["revealHistory"],
                      }))
                    }
                    className="cursor-pointer"
                  />
                  <span className="text-sm text-[#888888]">
                    {opt === "yes"
                      ? "Yes — own it"
                      : opt === "partial"
                        ? "Partial — focus on now"
                        : "No — don't mention it"}
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* Question 3: What tone? */}
          <div>
            <label className="block text-xs font-bold uppercase text-[#F5F5F5]">
              What tone?
            </label>
            <div className="mt-2 flex flex-col gap-2">
              {["formal", "conversational", "direct"].map((opt) => (
                <label key={opt} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="tone"
                    value={opt}
                    checked={state.tone === opt}
                    onChange={(e) =>
                      setState((prev) => ({
                        ...prev,
                        tone: e.target.value as TranslatorState["tone"],
                      }))
                    }
                    className="cursor-pointer"
                  />
                  <span className="text-sm text-[#888888] capitalize">{opt}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-6 flex gap-3">
          <button
            onClick={() => setStep("input")}
            className="flex-1 rounded-lg border border-[#222222] py-2 font-mono text-sm font-bold uppercase text-[#F5F5F5] hover:border-[#00FF41]/40"
          >
            Back
          </button>
          <button
            onClick={handleGenerate}
            className="flex-1 rounded-lg bg-[#00FF41] py-2 font-mono text-sm font-bold uppercase text-[#0a0a0a] hover:brightness-110"
          >
            Generate Message
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-[#00FF41]/30 bg-[#0f1f0f] p-6">
      <div className="mb-4">
        <p className="font-mono text-xs uppercase tracking-[0.24em] text-[#00FF41]">
          ✓ Done
        </p>
        <h3 className="mt-2 font-mono text-lg font-bold text-[#F5F5F5]">
          Copy and Send
        </h3>
      </div>

      <div className="rounded-lg border border-[#222222] bg-[#111111] p-4">
        <p className="whitespace-pre-wrap font-mono text-sm leading-6 text-[#888888]">
          {state.output}
        </p>
      </div>

      <button
        onClick={() => {
          navigator.clipboard.writeText(state.output.replace("[Cleaned message for employer audience]\n\n", ""));
          alert("Copied to clipboard!");
        }}
        className="mt-4 w-full rounded-lg bg-[#00FF41] py-2 font-mono text-sm font-bold uppercase text-[#0a0a0a] hover:brightness-110"
      >
        Copy to Clipboard
      </button>

      <button
        onClick={() => {
          setState({
            messyInput: "",
            revealHistory: "partial",
            context: "employer",
            tone: "conversational",
            output: "",
          });
          setStep("input");
        }}
        className="mt-3 w-full rounded-lg border border-[#222222] py-2 font-mono text-sm font-bold uppercase text-[#F5F5F5] hover:border-[#00FF41]/40"
      >
        Translate Another
      </button>
    </section>
  );
}
