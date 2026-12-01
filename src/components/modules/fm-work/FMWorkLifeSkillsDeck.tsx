"use client";

import React, { useMemo, useState } from "react";
import {
  evaluateFMWorkModuleSubmission,
  FM_WORK_MODULES,
  FM_WORK_MOTIVATION_MODES,
  FM_WORK_TRACKS,
  resolveFMWorkLookupPayload,
  type FMWorkModuleId,
  type FMWorkMotivationMode,
  type FMWorkSubmissionEvaluation,
  type FMWorkTrackId,
  type FMWorkUrgencyBand,
} from "../../../lib/modules/fm-work-lifeskills";

export default function FMWorkLifeSkillsDeck() {
  const [selectedTrack, setSelectedTrack] =
    useState<FMWorkTrackId>("FM_WORK_STABILITY");
  const [selectedModuleId, setSelectedModuleId] = useState<FMWorkModuleId>(
    "fm-work-01-relationships",
  );
  const [motivationMode, setMotivationMode] =
    useState<FMWorkMotivationMode>("CONQUER_YESTERDAY");
  const [threatDial, setThreatDial] = useState<number>(2);
  const [urgencyBand, setUrgencyBand] = useState<FMWorkUrgencyBand>("green");
  const [quarantineFlag, setQuarantineFlag] = useState<boolean>(false);
  const [reflectionText, setReflectionText] = useState<string>("");
  const [hasExplicitOpenCaseFlag, setHasExplicitOpenCaseFlag] =
    useState<boolean>(false);
  const [shareProofExternally, setShareProofExternally] =
    useState<boolean>(false);
  const [userCopyDeliveredFirst, setUserCopyDeliveredFirst] =
    useState<boolean>(true);
  const [submissionResult, setSubmissionResult] =
    useState<FMWorkSubmissionEvaluation | null>(null);
  const [submissionError, setSubmissionError] = useState<string | null>(null);

  const resolution = useMemo(
    () =>
      resolveFMWorkLookupPayload({
        userId: "demo-operator",
        track: selectedTrack,
        urgencyBand,
        threatDial,
        motivationMode,
        activeModuleId: selectedModuleId,
        partIndex: 3,
        quarantineFlag,
      }),
    [
      selectedTrack,
      urgencyBand,
      threatDial,
      motivationMode,
      selectedModuleId,
      quarantineFlag,
    ],
  );

  const activeModule = resolution.module;
  const activeTrackSpec = resolution.trackSpec;

  const handleEvaluateReflection = () => {
    setSubmissionError(null);
    try {
      const result = evaluateFMWorkModuleSubmission({
        userId: "demo-operator",
        moduleId: selectedModuleId,
        motivationMode,
        rawReflectionText: reflectionText,
        hasExplicitOpenCaseFlag,
        shareProofExternally,
        userCopyDeliveredFirst,
        artifactConsentId: shareProofExternally
          ? `consent-${selectedModuleId}-${Date.now()}`
          : null,
      });
      setSubmissionResult(result);
      if (result.warrantSafeFlush.flushed) {
        setReflectionText("");
      }
    } catch (err) {
      setSubmissionResult(null);
      setSubmissionError(
        err instanceof Error ? err.message : "Verification error",
      );
    }
  };

  return (
    <section
      style={{
        marginBottom: 40,
        padding: 28,
        borderRadius: 20,
        background: "rgba(12, 18, 12, 0.92)",
        border: "1px solid rgba(0, 255, 65, 0.25)",
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: 16,
          marginBottom: 24,
        }}
      >
        <div>
          <span
            style={{
              display: "inline-block",
              padding: "4px 10px",
              borderRadius: 6,
              background: "rgba(0, 255, 65, 0.14)",
              color: "#00FF41",
              fontSize: 11,
              fontWeight: 800,
              letterSpacing: "0.1em",
              textTransform: "uppercase",
              marginBottom: 8,
            }}
          >
            THE FM WORK · 14 CORE LIFE SKILLS &amp; HACKS ENGINE
          </span>
          <h2
            style={{
              margin: 0,
              fontSize: "clamp(22px, 3vw, 30px)",
              fontWeight: 800,
              color: "#f5f5f7",
            }}
          >
            Applied Reentry Operations, Credit Ramen &amp; Alef Care
          </h2>
          <p
            style={{
              margin: "6px 0 0",
              color: "#9aab9a",
              fontSize: 14,
              maxWidth: 760,
              lineHeight: 1.55,
            }}
          >
            Paired with the 9-Inning CBT Mental Health Ball below. Uses
            deterministic 4-mode motivational lookup routing (zero multi-turn
            chat bloat) and enforces Warrant-Safe Auto-Flush + 3-Column Membrane
            isolation.
          </p>
        </div>

        {/* Track Switcher */}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {(Object.keys(FM_WORK_TRACKS) as FMWorkTrackId[]).map((trackKey) => {
            const isSelected = selectedTrack === trackKey;
            return (
              <button
                key={trackKey}
                type="button"
                onClick={() => setSelectedTrack(trackKey)}
                style={{
                  padding: "10px 14px",
                  borderRadius: 10,
                  border: isSelected
                    ? "1px solid #00FF41"
                    : "1px solid rgba(255,255,255,0.12)",
                  background: isSelected
                    ? "rgba(0, 255, 65, 0.16)"
                    : "rgba(255,255,255,0.03)",
                  color: isSelected ? "#00FF41" : "#d4e0d4",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                {trackKey === "FINANCIAL_BALLAST"
                  ? "Track A: Financial Ballast & Credit Ramen"
                  : "Track B: Mental Health & Alef Care"}
              </button>
            );
          })}
        </div>
      </div>

      {/* Track Signature Model Card */}
      <div
        style={{
          padding: 18,
          borderRadius: 14,
          background: "rgba(255,255,255,0.03)",
          border: "1px solid rgba(255,255,255,0.08)",
          marginBottom: 22,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 10,
            marginBottom: 12,
          }}
        >
          <div>
            <div
              style={{
                fontSize: 12,
                fontWeight: 700,
                color: "#FFD046",
                textTransform: "uppercase",
                letterSpacing: "0.08em",
              }}
            >
              {activeTrackSpec.title}
            </div>
            <div style={{ fontSize: 15, fontWeight: 700, color: "#fff", marginTop: 2 }}>
              {activeTrackSpec.signatureModel.name}
            </div>
          </div>
          <div style={{ fontSize: 12, color: "#9aab9a", maxWidth: 460 }}>
            {activeTrackSpec.tagline}
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
            gap: 10,
          }}
        >
          {activeTrackSpec.signatureModel.breakdown.map((item) => (
            <div
              key={item.label}
              style={{
                padding: 12,
                borderRadius: 10,
                background: "rgba(0,0,0,0.35)",
                border: "1px solid rgba(255,255,255,0.06)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 6,
                  fontSize: 12,
                  fontWeight: 700,
                  color: "#00FF41",
                  marginBottom: 4,
                }}
              >
                <span>{item.label}</span>
                <span>{item.weightOrRule}</span>
              </div>
              <div style={{ fontSize: 11, color: "#b8c6b8", lineHeight: 1.45 }}>
                {item.detail}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Motivational Mode + Threat Dial Controls */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
          gap: 16,
          marginBottom: 22,
        }}
      >
        {/* 4 Motivational Modes */}
        <div
          style={{
            padding: 16,
            borderRadius: 14,
            background: "rgba(0,0,0,0.35)",
            border: "1px solid rgba(255,255,255,0.08)",
          }}
        >
          <div
            style={{
              fontSize: 11,
              fontWeight: 700,
              color: "#00FF41",
              textTransform: "uppercase",
              letterSpacing: "0.08em",
              marginBottom: 8,
            }}
          >
            4-Mode Motivational Delivery Lookup (Zero Chat Bloat)
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
            {(Object.keys(FM_WORK_MOTIVATION_MODES) as FMWorkMotivationMode[]).map(
              (modeKey) => {
                const modeSpec = FM_WORK_MOTIVATION_MODES[modeKey];
                const active = motivationMode === modeKey;
                return (
                  <button
                    key={modeKey}
                    type="button"
                    onClick={() => setMotivationMode(modeKey)}
                    style={{
                      padding: "6px 10px",
                      borderRadius: 8,
                      border: active
                        ? "1px solid #00FF41"
                        : "1px solid rgba(255,255,255,0.12)",
                      background: active
                        ? "rgba(0, 255, 65, 0.18)"
                        : "rgba(255,255,255,0.03)",
                      color: active ? "#00FF41" : "#c8d4c8",
                      fontSize: 11,
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    {modeSpec.label}
                  </button>
                );
              },
            )}
          </div>
          <div style={{ fontSize: 11, color: "#9aab9a", lineHeight: 1.45 }}>
            {FM_WORK_MOTIVATION_MODES[motivationMode].frame}
          </div>
        </div>

        {/* Threat Dial & High-Gravity Grounding Trigger */}
        <div
          style={{
            padding: 16,
            borderRadius: 14,
            background: "rgba(0,0,0,0.35)",
            border: "1px solid rgba(255,255,255,0.08)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 8,
            }}
          >
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: "#FFD046",
                textTransform: "uppercase",
                letterSpacing: "0.08em",
              }}
            >
              Threat Dial (Self-Reported Support Need): {threatDial}/10 · Band:{" "}
              {urgencyBand.toUpperCase()}
            </span>
            <label
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                fontSize: 11,
                color: "#c8d4c8",
              }}
            >
              <input
                type="checkbox"
                checked={quarantineFlag}
                onChange={(e) => setQuarantineFlag(e.target.checked)}
              />
              Corrupted-State Quarantine
            </label>
          </div>
          <input
            type="range"
            min={0}
            max={10}
            value={threatDial}
            onChange={(e) => {
              const val = Number(e.target.value);
              setThreatDial(val);
              setUrgencyBand(
                val >= 9
                  ? "black"
                  : val >= 8
                    ? "red"
                    : val >= 6
                      ? "orange"
                      : val >= 4
                        ? "yellow"
                        : "green",
              );
            }}
            style={{ width: "100%", accentColor: "#00FF41" }}
          />
          <div style={{ fontSize: 11, color: "#9aab9a", marginTop: 6 }}>
            Self-reported check-in for how much grounding and support you want right now
            (0–10, never a criminal-risk or relapse prediction). Slide to 8+ (or toggle
            Quarantine) for the 90-Second Grounding Interrupt.
          </div>
        </div>
      </div>

      {/* High-Gravity Grounding Interrupt Banner */}
      {resolution.highGravityInterrupt && (
        <div
          style={{
            padding: 18,
            borderRadius: 14,
            background: "rgba(255, 77, 79, 0.12)",
            border: "1px solid rgba(255, 77, 79, 0.5)",
            marginBottom: 22,
          }}
        >
          <div
            style={{
              fontSize: 12,
              fontWeight: 800,
              color: "#ff7875",
              letterSpacing: "0.08em",
              marginBottom: 6,
            }}
          >
            {resolution.highGravityInterrupt.headline}
          </div>
          <div style={{ fontSize: 12, color: "#ffd8bf", marginBottom: 10 }}>
            {resolution.highGravityInterrupt.corruptedStateQuarantineNote}
          </div>
          <ul style={{ margin: 0, paddingLeft: 18, color: "#fff", fontSize: 12 }}>
            {resolution.highGravityInterrupt.steps.map((step) => (
              <li key={step} style={{ marginBottom: 4 }}>
                {step}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* 14-Module Selector Pill Grid */}
      <div style={{ marginBottom: 20 }}>
        <div
          style={{
            fontSize: 11,
            fontWeight: 700,
            color: "#9aab9a",
            textTransform: "uppercase",
            letterSpacing: "0.08em",
            marginBottom: 8,
          }}
        >
          Select Any of the 14 Core Life Skills &amp; Hacks Modules (Batch 1: 01–06 ·
          Batch 2: 07–14)
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {FM_WORK_MODULES.map((mod) => {
            const active = mod.id === selectedModuleId;
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => {
                  setSelectedModuleId(mod.id);
                  setSubmissionResult(null);
                  setSubmissionError(null);
                }}
                style={{
                  padding: "8px 12px",
                  borderRadius: 10,
                  border: active
                    ? "1px solid #00FF41"
                    : "1px solid rgba(255,255,255,0.1)",
                  background: active
                    ? "rgba(0, 255, 65, 0.18)"
                    : "rgba(255,255,255,0.03)",
                  color: active ? "#00FF41" : "#d4e0d4",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                {String(mod.moduleNumber).padStart(2, "0")}. {mod.slug}
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Module 3-Part Detail Card */}
      <div
        style={{
          padding: 22,
          borderRadius: 16,
          background: "rgba(255,255,255,0.03)",
          border: "1px solid rgba(255,255,255,0.1)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 8,
            marginBottom: 14,
          }}
        >
          <div>
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: "#00FF41",
                textTransform: "uppercase",
              }}
            >
              Batch {activeModule.batch} · Domain: {activeModule.domainLink} ·{" "}
              {activeModule.track}
            </span>
            <h3 style={{ margin: "4px 0", fontSize: 22, fontWeight: 800, color: "#fff" }}>
              {activeModule.title}
            </h3>
            <p style={{ margin: 0, fontSize: 13, color: "#9aab9a" }}>
              {activeModule.subtitle}
            </p>
          </div>
        </div>

        {/* Part 1 & Part 2 Grid */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
            gap: 16,
            marginBottom: 18,
          }}
        >
          {[activeModule.part1, activeModule.part2].map((part) => (
            <div
              key={part.heading}
              style={{
                padding: 16,
                borderRadius: 12,
                background: "rgba(0,0,0,0.4)",
                border: "1px solid rgba(255,255,255,0.07)",
              }}
            >
              <div
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  color: "#FFD046",
                  marginBottom: 6,
                }}
              >
                {part.heading}
              </div>
              <p
                style={{
                  fontSize: 12,
                  color: "#c8d4c8",
                  lineHeight: 1.55,
                  margin: "0 0 10px",
                }}
              >
                {part.coreReality}
              </p>
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  color: "#00FF41",
                  marginBottom: 6,
                }}
              >
                Hack: {part.hackName}
              </div>
              <ul
                style={{
                  margin: 0,
                  paddingLeft: 16,
                  fontSize: 12,
                  color: "#e8ece8",
                  lineHeight: 1.5,
                }}
              >
                {part.hackSteps.map((s) => (
                  <li key={s} style={{ marginBottom: 4 }}>
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Part 3: Motivational Lookup + Warrant-Safe Reflection + Membrane Export */}
        <div
          style={{
            padding: 16,
            borderRadius: 12,
            background: "rgba(0, 255, 65, 0.06)",
            border: "1px solid rgba(0, 255, 65, 0.25)",
          }}
        >
          <div
            style={{
              fontSize: 11,
              fontWeight: 800,
              color: "#00FF41",
              textTransform: "uppercase",
              marginBottom: 4,
            }}
          >
            Part 3 — Operator Move ({FM_WORK_MOTIVATION_MODES[motivationMode].label}{" "}
            Frame)
          </div>
          <p
            style={{
              margin: "0 0 10px",
              fontSize: 14,
              fontWeight: 700,
              color: "#fff",
            }}
          >
            &ldquo;{resolution.selectedMotivationCopy}&rdquo;
          </p>
          <p style={{ margin: "0 0 10px", fontSize: 12, color: "#c8d4c8" }}>
            Prompt: {activeModule.part3.interactivePrompt}
          </p>

          <textarea
            rows={3}
            value={reflectionText}
            onChange={(e) => setReflectionText(e.target.value)}
            placeholder="Write your operator action step here (locked in private recovery_core vault; open-case details auto-flush)..."
            style={{
              width: "100%",
              padding: 10,
              borderRadius: 10,
              background: "#0a0f0a",
              border: "1px solid rgba(255,255,255,0.16)",
              color: "#fff",
              fontSize: 13,
              marginBottom: 10,
            }}
          />

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 14,
              alignItems: "center",
              marginBottom: 12,
              fontSize: 12,
              color: "#c8d4c8",
            }}
          >
            <label style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <input
                type="checkbox"
                checked={hasExplicitOpenCaseFlag}
                onChange={(e) => setHasExplicitOpenCaseFlag(e.target.checked)}
              />
              Open charge / unadjudicated case (Warrant-Safe Auto-Flush)
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <input
                type="checkbox"
                checked={shareProofExternally}
                onChange={(e) => setShareProofExternally(e.target.checked)}
              />
              Approve neutral Completion Proof Blurb for External Packet (raw
              reflection stays locked)
            </label>
            {shareProofExternally && (
              <label style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <input
                  type="checkbox"
                  checked={userCopyDeliveredFirst}
                  onChange={(e) => setUserCopyDeliveredFirst(e.target.checked)}
                />
                Deliver my personal copy first (INV-USER-COPY-FIRST)
              </label>
            )}
          </div>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 10,
            }}
          >
            <button
              type="button"
              onClick={handleEvaluateReflection}
              style={{
                padding: "10px 16px",
                borderRadius: 10,
                background: "#00FF41",
                color: "#0a0f0a",
                fontWeight: 800,
                fontSize: 12,
                border: "none",
                cursor: "pointer",
              }}
            >
              Verify &amp; Log FM Work Step →
            </button>
            <span style={{ fontSize: 11, color: "#9aab9a" }}>
              Verified Citation:{" "}
              <a
                href={activeModule.part3.citation.url}
                target="_blank"
                rel="noreferrer"
                style={{ color: "#00FF41", textDecoration: "underline" }}
              >
                {activeModule.part3.citation.sourceId}
              </a>
            </span>
          </div>

          {submissionError && (
            <div
              style={{
                marginTop: 12,
                padding: 12,
                borderRadius: 10,
                background: "rgba(255, 77, 79, 0.16)",
                border: "1px solid rgba(255, 77, 79, 0.45)",
                color: "#ffccc7",
                fontSize: 12,
              }}
            >
              Invariant Gate Blocked Export: {submissionError}
            </div>
          )}

          {submissionResult && (
            <div
              style={{
                marginTop: 12,
                padding: 14,
                borderRadius: 10,
                background: "rgba(0,0,0,0.5)",
                border: "1px solid rgba(0, 255, 65, 0.3)",
                fontSize: 12,
                color: "#d4e0d4",
              }}
            >
              <div style={{ fontWeight: 700, color: "#00FF41", marginBottom: 4 }}>
                {submissionResult.warrantSafeFlush.flushed
                  ? "Warrant-Safe Auto-Flush Triggered (Zero Case Facts Stored)"
                  : "Reflection Locked in Private Recovery Vault (INV-MEMBRANE-ISOLATION)"}
              </div>
              {submissionResult.warrantSafeFlush.sparkyNotice && (
                <p style={{ margin: "4px 0", color: "#FFD046" }}>
                  {submissionResult.warrantSafeFlush.sparkyNotice}
                </p>
              )}
              <div>
                External Proof Signals Approved:{" "}
                <strong>
                  {submissionResult.membraneBoundary.approvedForExternalExport.length}
                </strong>{" "}
                · Blocked Private/Recovery Signals:{" "}
                <strong>
                  {submissionResult.membraneBoundary.blockedSignals.length}
                </strong>
              </div>
              {submissionResult.publicationReceipt && (
                <div style={{ marginTop: 4, color: "#00FF41" }}>
                  Publication Receipt:{" "}
                  {submissionResult.publicationReceipt.id} (Status:{" "}
                  {submissionResult.publicationReceipt.status}, User Copy Sent First)
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
