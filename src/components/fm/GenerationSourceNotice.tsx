"use client";

import type { FMGenerationMetadata } from "../../lib/fm-generation-metadata";
import { useState } from "react";

type GenerationSourceNoticeProps = {
  metadata: FMGenerationMetadata;
  tone?: "dark" | "light";
  compact?: boolean;
  title?: string;
};

function getSourceBadge(metadata: FMGenerationMetadata) {
  if (metadata.source === "llm") {
    return "AI-assisted";
  }

  if (metadata.source === "fallback") {
    return "Fallback";
  }

  return "Deterministic";
}

function getToneClasses(tone: "dark" | "light") {
  if (tone === "light") {
    return {
      wrapper: "border-black/10 bg-white/70 text-black",
      muted: "text-black/55",
      badge: "border-black/10 bg-black/[0.04] text-black/65",
      button: "border-black/10 text-black/65 hover:border-black/30",
      details: "border-black/10 bg-black/[0.03] text-black/72",
    };
  }

  return {
    wrapper: "border-white/10 bg-black/30 text-white",
    muted: "text-white/55",
    badge: "border-white/10 bg-white/5 text-white/65",
    button: "border-white/10 text-white/65 hover:border-white/30",
    details: "border-white/10 bg-black/35 text-white/72",
  };
}

export default function GenerationSourceNotice({
  metadata,
  tone = "dark",
  compact = false,
  title = "Source transparency",
}: GenerationSourceNoticeProps) {
  const [showDetails, setShowDetails] = useState(false);
  const toneClasses = getToneClasses(tone);

  return (
    <div className={`rounded-[1.25rem] border p-4 ${toneClasses.wrapper}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className={`text-xs font-semibold uppercase tracking-[0.2em] ${toneClasses.muted}`}>
            {title}
          </p>
          <p className="mt-2 text-sm leading-6">{metadata.description}</p>
        </div>
        <button
          className={`rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] transition ${toneClasses.button}`}
          onClick={() => setShowDetails((value) => !value)}
          type="button"
        >
          {showDetails ? "Hide details" : "Developer details"}
        </button>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <span className={`rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] ${toneClasses.badge}`}>
          {metadata.label}
        </span>
        <span className={`rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] ${toneClasses.badge}`}>
          Source: {getSourceBadge(metadata)}
        </span>
        <span className={`rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] ${toneClasses.badge}`}>
          LLM: {metadata.llmStatus.replaceAll("-", " ")}
        </span>
        {!compact ? (
          <span className={`rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] ${toneClasses.badge}`}>
            Generated: {new Date(metadata.generatedAt).toLocaleString()}
          </span>
        ) : null}
      </div>

      {showDetails ? (
        <div className={`mt-4 grid gap-3 rounded-2xl border p-4 text-sm leading-6 ${toneClasses.details}`}>
          <p>
            <span className="font-semibold">source:</span> {metadata.source}
          </p>
          <p>
            <span className="font-semibold">llm_status:</span> {metadata.llmStatus}
          </p>
          <p>
            <span className="font-semibold">model:</span> {metadata.model ?? "none"}
          </p>
          <p>
            <span className="font-semibold">fallback_reason:</span> {metadata.fallbackReason ?? "none"}
          </p>
          <p>
            <span className="font-semibold">generated_at:</span> {metadata.generatedAt}
          </p>
          <p>
            <span className="font-semibold">mode:</span> {metadata.mode}
          </p>
        </div>
      ) : null}
    </div>
  );
}
