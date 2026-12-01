"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { createVerificationRecord, generateEventHash } from "../../../lib/fmkb-verification";

type VerificationGateState =
  | { status: "checking" }
  | { status: "verified"; mode: "stripe_paid" | "dev_preview" }
  | { status: "denied"; reason: string };

export default function KitBundleGeneratorPage() {
  const [gate, setGate] = useState<VerificationGateState>({ status: "checking" });
  const [fullName, setFullName] = useState("Jordan Alvarez");
  const [cityState, setCityState] = useState("Provo, Utah");
  const [recordContext, setRecordContext] = useState(
    "Non-violent felony conviction from 2021 during an untreated period of addiction and instability.",
  );
  const [turningPoint, setTurningPoint] = useState(
    "Completed intensive outpatient treatment, rebuilt daily structure, and maintained consistent verified check-ins.",
  );
  const [currentProof, setCurrentProof] = useState(
    "Showing up on time every day, reliable transportation locked in, and documented work references available.",
  );
  const [targetRole, setTargetRole] = useState("Operations & Warehouse Lead");

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get("session_id");
    const mode = params.get("mode");
    const query = new URLSearchParams();
    if (sessionId) query.set("session_id", sessionId);
    if (mode) query.set("mode", mode);

    fetch(`/api/kit/verify?${query.toString()}`, { cache: "no-store" })
      .then(async (res) => {
        const data = (await res.json()) as {
          verified?: boolean;
          mode?: "stripe_paid" | "dev_preview" | "denied";
          reason?: string;
        };
        if (!active) return;
        if (res.ok && data.verified) {
          setGate({
            status: "verified",
            mode: data.mode === "dev_preview" ? "dev_preview" : "stripe_paid",
          });
        } else {
          setGate({
            status: "denied",
            reason:
              data.reason ||
              "A verified Stripe checkout session is required to unlock Narrative Kit Direct.",
          });
        }
      })
      .catch(() => {
        if (!active) return;
        setGate({
          status: "denied",
          reason: "Unable to verify Narrative Kit checkout status.",
        });
      });

    return () => {
      active = false;
    };
  }, []);

  const bundle = useMemo(() => {
    const contentDigest = generateEventHash(
      JSON.stringify({ fullName, cityState, recordContext, turningPoint, currentProof, targetRole }),
    );
    const verification = createVerificationRecord({
      userId: "kit-direct-session",
      sessionId: "kit-5-artifact-bundle",
      verificationLevel: "timestamp",
      integrityStatus: "verified",
      integrityHash: contentDigest,
      moduleName: "Narrative Kit Direct ($79 One-Time Bundle)",
      assignment: "5-Artifact Hashed PDF Bundle",
      status: "verified",
    });

    return {
      verification,
      artifacts: [
        {
          num: "01",
          icon: "🪞",
          title: "Self Narrative (Identity Reconstruction)",
          subtitle: "For your own clarity and daily anchor — never apologizing for surviving",
          body: [
            `My record lists a charge from a chapter I have already outgrown: ${recordContext}`,
            `What changed was not luck—it was structure and honest work: ${turningPoint}`,
            `Today in ${cityState}, I am defined by what I do consistently: ${currentProof}`,
          ],
        },
        {
          num: "02",
          icon: "💼",
          title: "Employer Narrative (Interview & Disclosure Script)",
          subtitle: `Tailored for hiring managers & applications (${targetRole})`,
          body: [
            `"Before you run the background check, I want you to hear it directly from me. ${recordContext}"`,
            `"Since then, I took full ownership of my recovery and routine: ${turningPoint}"`,
            `"Right now, ${currentProof} I'm not asking for a favor—I'm asking to be measured by the work and reliability I bring to this ${targetRole} role every day."`,
          ],
        },
        {
          num: "03",
          icon: "⚖️",
          title: "Court & Supervision Narrative (Accountability Statement)",
          subtitle: "Structured for judges, parole/probation boards, and compliance reviews",
          body: [
            `Respectfully submitted regarding ${fullName} (${cityState}): I accept full responsibility for the conduct reflected in my prior record (${recordContext}).`,
            `Rather than offering excuses, I have focused on measurable rehabilitation and compliance: ${turningPoint}`,
            `My current stability is documented and verifiable: ${currentProof}`,
          ],
        },
        {
          num: "04",
          icon: "📄",
          title: "One-Page Story Card (Desk Handout)",
          subtitle: "Single-page executive snapshot to hand across any desk",
          body: [
            `CANDIDATE: ${fullName} · LOCATION: ${cityState} · TARGET LANE: ${targetRole}`,
            `ACCOUNTABILITY SUMMARY: ${recordContext}`,
            `DOCUMENTED TURNAROUND: ${turningPoint}`,
            `CURRENT VERIFIED READINESS: ${currentProof}`,
          ],
        },
        {
          num: "05",
          icon: "🔐",
          title: "Verification Cover Sheet (SHA-256 Integrity Manifest)",
          subtitle: "Cryptographic timestamp & non-storage privacy attestation",
          body: [
            `VERIFICATION CODE: ${verification.code} · TIMESTAMP: ${verification.createdAt}`,
            `EVENT HASH (SHA-256 MANIFEST): ${verification.eventHash}`,
            `ATTESTATION: Generated by Felon's Melon Narrative Kit Direct from first-person user inputs. Session answers are not stored, resold, or shared with third parties. Not legal advice.`,
          ],
        },
      ],
    };
  }, [cityState, currentProof, fullName, recordContext, targetRole, turningPoint]);

  if (gate.status === "checking") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#060606] px-4 font-mono text-[#f2ede4]">
        <div className="w-full max-w-md rounded-2xl border border-[#1e2e1e] bg-[#111] p-8 text-center">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#00FF41]">
            Narrative Kit Direct
          </p>
          <h1 className="mt-3 font-sans text-xl font-bold text-white">
            Verifying checkout authorization...
          </h1>
          <p className="mt-2 font-sans text-xs text-[#9aab9a]">
            Checking Stripe payment status before unlocking your 5-artifact generator.
          </p>
        </div>
      </main>
    );
  }

  if (gate.status === "denied") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#060606] px-4 font-mono text-[#f2ede4]">
        <div className="w-full max-w-lg rounded-2xl border border-[#e8325a]/40 bg-[#111] p-8">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#e8325a]">
            Checkout Verification Required
          </p>
          <h1 className="mt-2 font-sans text-2xl font-bold text-white">
            Your Narrative Kit Bundle is locked
          </h1>
          <p className="mt-3 font-sans text-sm leading-relaxed text-[#c9c3b8]">
            {gate.reason}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/kit"
              className="rounded-lg bg-[#00FF41] px-4 py-2.5 text-xs font-black uppercase tracking-wider text-[#050805] hover:brightness-110"
            >
              Return to Narrative Kit Checkout →
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#060606] px-4 py-10 font-mono text-[#f2ede4] sm:px-6">
      <div className="mx-auto max-w-4xl space-y-8">
        {/* Top Action Bar (Hidden when printing PDF) */}
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#00FF41]/35 bg-[#0d140d] px-5 py-4 print:hidden">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#00FF41]">
              Felon&apos;s Melon · Narrative Kit Direct (
              {gate.mode === "dev_preview" ? "Local Dev Preview Only" : "$79 Bundle Unlocked"})
            </p>
            <h1 className="mt-1 font-sans text-xl font-black text-white">
              Your 5-Artifact SHA-256 Verified Bundle
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/kit"
              className="rounded-lg border border-white/15 px-3 py-2 text-xs text-[#9aab9a] hover:text-white"
            >
              ← Back to /kit
            </Link>
            <Link
              href="/app/dossier"
              className="rounded-lg border border-[#c9a84c]/40 bg-[#c9a84c]/10 px-3.5 py-2 text-xs font-bold uppercase text-[#c9a84c] hover:bg-[#c9a84c]/20"
            >
              Open Full Editorial Dossier →
            </Link>
            <button
              type="button"
              onClick={() => window.print()}
              className="rounded-lg bg-[#00FF41] px-4 py-2 text-xs font-black uppercase tracking-wider text-[#050805] hover:brightness-110"
            >
              Print / Save 5-Artifact PDF →
            </button>
          </div>
        </header>

        {/* Session-Only Intake Customizer (Hidden on Print) */}
        <section className="rounded-2xl border border-[#1e2e1e] bg-[#111] p-6 print:hidden">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#c9a84c]">
            Session-Only Fact Input (Not Stored Beyond Your Session)
          </p>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <label className="block text-xs text-[#9aab9a]">
              Your Name
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.currentTarget.value)}
                className="mt-1 w-full rounded-lg border border-[#242424] bg-[#060606] px-3 py-2 font-sans text-sm text-white"
              />
            </label>
            <label className="block text-xs text-[#9aab9a]">
              City &amp; State
              <input
                type="text"
                value={cityState}
                onChange={(e) => setCityState(e.currentTarget.value)}
                className="mt-1 w-full rounded-lg border border-[#242424] bg-[#060606] px-3 py-2 font-sans text-sm text-white"
              />
            </label>
            <label className="block text-xs text-[#9aab9a]">
              Target Job / Goal
              <input
                type="text"
                value={targetRole}
                onChange={(e) => setTargetRole(e.currentTarget.value)}
                className="mt-1 w-full rounded-lg border border-[#242424] bg-[#060606] px-3 py-2 font-sans text-sm text-white"
              />
            </label>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <label className="block text-xs text-[#9aab9a]">
              1. What happened (brief, honest context)
              <textarea
                rows={3}
                value={recordContext}
                onChange={(e) => setRecordContext(e.currentTarget.value)}
                className="mt-1 w-full rounded-lg border border-[#242424] bg-[#060606] p-2.5 font-sans text-xs text-white"
              />
            </label>
            <label className="block text-xs text-[#9aab9a]">
              2. What changed (treatment / turning point)
              <textarea
                rows={3}
                value={turningPoint}
                onChange={(e) => setTurningPoint(e.currentTarget.value)}
                className="mt-1 w-full rounded-lg border border-[#242424] bg-[#060606] p-2.5 font-sans text-xs text-white"
              />
            </label>
            <label className="block text-xs text-[#9aab9a]">
              3. What is true today (proof &amp; stability)
              <textarea
                rows={3}
                value={currentProof}
                onChange={(e) => setCurrentProof(e.currentTarget.value)}
                className="mt-1 w-full rounded-lg border border-[#242424] bg-[#060606] p-2.5 font-sans text-xs text-white"
              />
            </label>
          </div>
        </section>

        {/* The 5 Printable Hashed Artifacts */}
        <div className="space-y-6">
          {bundle.artifacts.map((art) => (
            <article
              key={art.num}
              className="rounded-2xl border border-[#242424] border-t-2 border-t-[#00FF41] bg-[#111] p-6 sm:p-8"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#242424] pb-4">
                <div className="flex items-center gap-3">
                  <span className="text-xl">{art.icon}</span>
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#00FF41]">
                      ARTIFACT {art.num} / 05
                    </span>
                    <h2 className="font-sans text-xl font-bold text-white">{art.title}</h2>
                  </div>
                </div>
                <span className="rounded border border-[#00FF41]/30 bg-[#00FF41]/10 px-2.5 py-1 text-[10px] font-bold uppercase text-[#00FF41]">
                  SHA-256 CODE: {bundle.verification.code}
                </span>
              </div>

              <p className="mt-3 font-sans text-xs italic text-[#c9a84c]">{art.subtitle}</p>

              <div className="mt-4 space-y-3 font-sans text-sm leading-relaxed text-[#e8e0d0]">
                {art.body.map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}
