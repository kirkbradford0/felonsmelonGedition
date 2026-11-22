"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  formatContextSheetDownloadText,
  loadLivingInterviewContext,
  type LivingInterviewContextState,
} from "../../lib/fm-living-interview-context";
import {
  calculatePretrialEconomicPressureIndex,
  createDefaultBaselineMemory,
  runMythosInferencePipeline,
  type EvidenceTaxonomyClass,
  type UserBaselineMemory,
} from "../../lib/inference/pipeline";
import {
  computeMonthlyPricing,
  type ByokProvider,
} from "../../lib/pricing/pricing-engine";
import {
  auditCustomGrainForExport,
  detectImmediateAttorneyUrgency,
  enforceMembraneExportBoundary,
  generateRowdyMelonName,
} from "../../lib/membrane-boundary";
import {
  FCRA_HIGH_SALARY_THRESHOLD,
  filterRecords,
  sortByImpact,
  type RawRecord,
} from "../../lib/fm-record-filter";
import { buildRecordView } from "../../lib/fm-record-columns";
import {
  NOT_LEGAL_ADVICE,
  buildPathItem,
  createPath,
  validatePath,
} from "../../lib/fm-path";
import {
  KINLOA_STAGING_ACCOUNT,
  KINLOA_STAGING_FOLDER,
  KIRK_PRIMARY_PLACEMENT_FOLDER,
  buildKinloaStagingManifest,
  promoteKinloaStagingToPrimaryDrive,
} from "../../lib/intake/kinloa-gdrive-bridge";

export type PrivacyDisposition = "shared" | "private" | "unsure_private";

export type SparkyPrivacyScope = {
  id: string;
  label: string;
  category: "recovery_core" | "employment_inference";
  disposition: PrivacyDisposition;
  evidenceClass: EvidenceTaxonomyClass;
  description: string;
};

export type PublicScanFinding = {
  id: string;
  sourceName: string;
  sourceType: "mugshot_scraper" | "data_broker" | "local_news_blotter" | "court_aggregator";
  snippet: string;
  riskLevel: "high" | "medium" | "low";
  removalStatus: "detected" | "removal_requested" | "suppressed";
};

export type OfficialRecordEntry = {
  id: string;
  docketOrCaseRef: string;
  officialClassification: string;
  publicScraperClaim: string;
  discrepancyNote: string;
  expungementOrReliefCheck: string;
  daysDetainedPretrial: number;
  bailAmountUsd: number;
  releasedSameDayAsPlea: boolean;
};

const INITIAL_PRIVACY_SCOPES: SparkyPrivacyScope[] = [
  {
    id: "scope-work-availability",
    label: "Shift & Wage Floor Availability",
    category: "employment_inference",
    disposition: "shared",
    evidenceClass: "SELF_REPORT",
    description:
      "Permits Nikola / Employment Inference client to match shifts, transit radius, and $20+/hr wage floor.",
  },
  {
    id: "scope-gap-framing",
    label: "Approved Employment Gap Statement",
    category: "employment_inference",
    disposition: "shared",
    evidenceClass: "SELF_REPORT",
    description:
      "Shares only your approved neutral 2-sentence gap framing with your user-owned letter builder.",
  },
  {
    id: "scope-recovery-vault",
    label: "Core Recovery & Active-Use Check-In Notes",
    category: "recovery_core",
    disposition: "private",
    evidenceClass: "SELF_REPORT",
    description:
      "FTC HBNR / WA MHMDA Isolated Class: Strictly locked in Main Recovery DB. Zero ad-tech, zero employer access.",
  },
  {
    id: "scope-neuro-scaffolding",
    label: "Executive Function & Sensory Pacing",
    category: "recovery_core",
    disposition: "unsure_private",
    evidenceClass: "INFERENCE",
    description:
      "Unsure means private. Used only by Sparky/Gabriel to pace daily tasks without disclosing any diagnosis.",
  },
];

const INITIAL_PUBLIC_FINDINGS: PublicScanFinding[] = [
  {
    id: "scan-1",
    sourceName: "CountyBookingsArchive-UT.example",
    sourceType: "mugshot_scraper",
    snippet: "Unverified booking scrape indexing arrest citation without final disposition.",
    riskLevel: "high",
    removalStatus: "detected",
  },
  {
    id: "scan-2",
    sourceName: "PeopleSearchBroker-Index.example",
    sourceType: "data_broker",
    snippet: "Stale public profile listing outdated county docket entry from prior address.",
    riskLevel: "medium",
    removalStatus: "detected",
  },
  {
    id: "scan-3",
    sourceName: "RegionalDocketMirror.example",
    sourceType: "court_aggregator",
    snippet: "Automated court calendar mirror missing subsequent dismissal/amendment.",
    riskLevel: "low",
    removalStatus: "removal_requested",
  },
];

const OFFICIAL_RECORD_ENTRIES: OfficialRecordEntry[] = [
  {
    id: "rec-1",
    docketOrCaseRef: "Utah District Docket #24-CR-00814 (Sample Verified View)",
    officialClassification: "Amended / Reduced Disposition — Supervision Completed",
    publicScraperClaim: "Lists original booking charge as active felony without disposition",
    discrepancyNote:
      "Public scraper omits charge reduction and completion receipt. Plea entered after 14 days pretrial detention (Deal Clock proxy match).",
    expungementOrReliefCheck: "Utah Clean Slate / Certificate of Eligibility check recommended",
    daysDetainedPretrial: 14,
    bailAmountUsd: 5000,
    releasedSameDayAsPlea: true,
  },
  {
    id: "rec-2",
    docketOrCaseRef: "Municipal Citation #25-CT-00192 (Sample Verified View)",
    officialClassification: "Dismissed Without Conviction (7-Year Non-Conviction Shield)",
    publicScraperClaim: "Indexed under arrest blotter search results",
    discrepancyNote:
      "Arrest did not result in conviction. Protected under FCRA 7-year non-conviction shield & fair-chance rules.",
    expungementOrReliefCheck: "Eligible for immediate arrest-record removal request",
    daysDetainedPretrial: 2,
    bailAmountUsd: 0,
    releasedSameDayAsPlea: false,
  },
];

export type GrainPreset = "minimal" | "neutral_factual" | "custom_grain";

export default function ThreeColumnMembraneDashboard() {
  // Live 1.0 Mythos Inference Bar (Feeds Column 1 & Coach Router)
  const [checkinMessage, setCheckinMessage] = useState(
    "Still on paper in Utah County, showed up to my shift on time today, need to explain the box on a warehouse application.",
  );
  const [baselineMemory, setBaselineMemory] = useState<UserBaselineMemory>(() =>
    createDefaultBaselineMemory("dashboard-member"),
  );

  const liveInference = useMemo(
    () =>
      runMythosInferencePipeline({
        userId: "dashboard-member",
        message: checkinMessage,
        baselineMemory,
      }),
    [baselineMemory, checkinMessage],
  );

  // Column 1 State: What you told Sparky ("Choose what you're comfortable sharing. Unsure means private.")
  const [privacyScopes, setPrivacyScopes] =
    useState<SparkyPrivacyScope[]>(INITIAL_PRIVACY_SCOPES);
  const [grainPreset, setGrainPreset] = useState<GrainPreset>("neutral_factual");
  const [customGrainInput, setCustomGrainInput] = useState(
    "I experienced a brief work disruption that is resolved. My schedule is stable, my transportation is locked in, and I am ready for full-time shift work immediately.",
  );
  const [grainSavedAt, setGrainSavedAt] = useState<string | null>(null);

  // Column 2 State: What's out there (Identity confirmation + Session-ephemeral scan)
  const [identityConfirmedForScan, setIdentityConfirmedForScan] = useState(false);
  const [scanFindings, setScanFindings] =
    useState<PublicScanFinding[]>(INITIAL_PUBLIC_FINDINGS);
  const [scanConfirmed, setScanConfirmed] = useState(false);

  // Column 3 State: Pretrial Economic Pressure Index (PEPI) & Official Record Comparison + Record Flow A-H Engine
  const [expectedAnnualSalary, setExpectedAnnualSalary] = useState<number>(52000);

  const pepi = useMemo(
    () =>
      calculatePretrialEconomicPressureIndex({
        daysDetainedPretrial: 14,
        bailAmountUsd: 5000,
        monthlyIncomeUsd: 1850,
        releasedWithin24HoursOfPlea: true,
        disruptions: ["job_lost", "vehicle_impounded"],
      }),
    [],
  );

  // Live Record Flow Stage B -> Stage C -> Stage E Pipeline inside Column 3
  const recordFlowOutput = useMemo(() => {
    const rawRecords: RawRecord[] = [
      {
        id: "rec-ut-2016-dismissed",
        sourceId: "src-utah-courts-25-ct-00192",
        fullName: "Member Verified Subject",
        dateOfBirth: "1991-04-12",
        jurisdiction: "UT",
        eventDate: "2016-05-14",
        disposition: "Dismissed Without Prejudice",
        offenseClass: "Class B Misdemeanor Arrest",
        matchConfidence: 0.98,
        sealed: false,
      },
      {
        id: "rec-ut-2024-amended",
        sourceId: "src-utah-courts-24-cr-00814",
        fullName: "Member Verified Subject",
        dateOfBirth: "1991-04-12",
        jurisdiction: "UT",
        eventDate: "2024-02-19",
        disposition: "Plea Guilty — Amended Reduced Disposition",
        offenseClass: "Class A Misdemeanor (Reduced)",
        matchConfidence: 0.99,
        sealed: false,
      },
      {
        id: "rec-ut-2019-sealed",
        sourceId: "src-utah-bci-expunged-19",
        fullName: "Member Verified Subject",
        dateOfBirth: "1991-04-12",
        jurisdiction: "UT",
        eventDate: "2019-08-03",
        disposition: "Dismissed",
        offenseClass: "Infraction / Citation",
        matchConfidence: 0.97,
        sealed: true,
      },
    ];

    const filtered = sortByImpact(
      filterRecords(
        rawRecords,
        {
          fullName: "Member Verified Subject",
          dateOfBirth: "1991-04-12",
          jurisdiction: "UT",
        },
        {
          now: new Date("2026-04-19T12:00:00Z"),
          expectedAnnualSalary,
        },
      ),
    );

    const view = buildRecordView(
      filtered,
      {
        "rec-ut-2016-dismissed": "2016-05-14",
        "rec-ut-2024-amended": "2024-02-19",
        "rec-ut-2019-sealed": "2019-08-03",
      },
      {
        jurisdiction: "UT",
        sourceById: {
          "rec-ut-2016-dismissed": "src-utah-courts-25-ct-00192",
          "rec-ut-2024-amended": "src-utah-courts-24-cr-00814",
          "rec-ut-2019-sealed": "src-utah-bci-expunged-19",
        },
        verifiedExpungementCitations: {
          "rec-ut-2016-dismissed": {
            text: "Utah Code § 77-40a-205 — Automatic expungement of clean slate eligible dismissal entries.",
            url: "https://le.utah.gov/xcode/Title77/Chapter40A/77-40a-S205.html",
          },
        },
        generatedAt: "2026-04-19T12:00:00Z",
      },
    );

    const pathItems = [
      buildPathItem({
        id: "path-fcra-1681c",
        kind: "statute",
        title: "Federal Fair Credit Reporting Act 7-Year Non-Conviction Rule",
        detail:
          "15 U.S.C. § 1681c(a)(2) prohibits consumer reporting agencies from reporting records of arrest or non-conviction that antedate the report by more than seven years, subject to the 1681c(b)(3) $75,000 salary exemption.",
        citation: {
          sourceId: "src-uscode-1681c",
          url: "https://www.law.cornell.edu/uscode/text/15/1681c",
          quote:
            "Records of arrest that, from date of entry, antedate the report by more than seven years.",
        },
      }),
      buildPathItem({
        id: "path-utah-bci-form",
        kind: "form",
        title: "Utah Bureau of Criminal Identification Certificate of Eligibility Application",
        detail:
          "Official Utah DPS BCI portal listing statutory fee schedule and petition instructions for state record review.",
        citation: {
          sourceId: "src-utah-bci-portal",
          url: "https://bci.utah.gov/expungements/",
          quote:
            "Applicants must apply for a Certificate of Eligibility from BCI prior to filing a petition where required by statute.",
        },
      }),
    ];

    const userPath = createPath({
      userId: "dashboard-member",
      readiness: "needs-income-now",
      items: pathItems,
      generatedAt: "2026-04-19T12:00:00Z",
    });

    const validation = validatePath(userPath);

    return { view, userPath, validation };
  }, [expectedAnnualSalary]);

  // Pricing Engine State: Base $19.95/mo -> 50% off via Module completion or BYOK
  const [cbtCompleted, setCbtCompleted] = useState(false);
  const [byokEnabled, setByokEnabled] = useState(false);
  const [byokProvider, setByokProvider] = useState<ByokProvider>("gemini");
  const [byokApiKeyInput, setByokApiKeyInput] = useState("");
  const [livingContext, setLivingContext] = useState<LivingInterviewContextState | null>(null);

  useEffect(() => {
    const loaded = loadLivingInterviewContext();
    if (!loaded) return;
    setLivingContext(loaded);
    if (loaded.goals.some((g) => g.trim())) {
      setThreeGoalsInput([
        loaded.goals[0] || "Land a $22+/hr CDL or warehouse lead role",
        loaded.goals[1] || "Get my dismissal & 7-year records cleaned up",
        loaded.goals[2] || "Lock in stable housing with zero background drama",
      ]);
    }
    if (loaded.frictions.some((f) => f.trim())) {
      setThreeFrictionsInput([
        loaded.frictions[0] || "Background check anxiety on job applications",
        loaded.frictions[1] || "Old mugshot & court docket links on Google",
        loaded.frictions[2] || "Tight schedule with weekly PO / court check-ins",
      ]);
    }
    if (loaded.scrapeCompleted) {
      setIdentityConfirmedForScan(true);
      setScanConfirmed(true);
    }
    if (loaded.contentToClearInput.trim() || loaded.selectedClearTags.length > 0) {
      const clearSummary =
        loaded.contentToClearInput.trim() || loaded.selectedClearTags.join(", ");
      setPrivacyScopes((prev) => {
        if (prev.some((p) => p.id === "scope-sparky-interview-clear")) return prev;
        return [
          {
            id: "scope-sparky-interview-clear",
            label: "Sparky Interview Clear / Privacy Directive",
            category: "recovery_core",
            evidenceClass: "SELF_REPORT",
            disposition: "private",
            description: clearSummary,
          },
          ...prev,
        ];
      });
    }
  }, []);

  const handleDownloadLivingContextTxt = () => {
    if (!livingContext || typeof window === "undefined") return;
    const text = formatContextSheetDownloadText(livingContext);
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "felons-melon-context-sheet-and-letter.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  const pricing = computeMonthlyPricing({
    cbtModuleCompleted: cbtCompleted,
    byokEnabled,
    byokProvider,
    byokKeyConfigured: Boolean(byokApiKeyInput.trim()),
  });

  const handleCycleDisposition = (id: string) => {
    setPrivacyScopes((prev) =>
      prev.map((scope) => {
        if (scope.id !== id) return scope;
        // Core recovery scopes stay private or unsure_private by default
        const order: PrivacyDisposition[] =
          scope.category === "recovery_core"
            ? ["private", "unsure_private"]
            : ["shared", "unsure_private", "private"];
        const nextIdx = (order.indexOf(scope.disposition) + 1) % order.length;
        return {
          ...scope,
          disposition: order[nextIdx],
        };
      }),
    );
  };

  const handlePushInferenceToColumn1 = () => {
    setBaselineMemory(liveInference.baselineMemory);
    const synced: SparkyPrivacyScope[] = liveInference.membraneSignals.map((sig) => ({
      id: sig.id,
      label: sig.label,
      category: sig.category,
      disposition: sig.visibility,
      evidenceClass: sig.evidenceClass,
      description: sig.description,
    }));

    setPrivacyScopes((prev) => {
      const existingIds = new Set(synced.map((s) => s.id));
      return [...synced, ...prev.filter((p) => !existingIds.has(p.id))];
    });
  };

  const handleSaveCustomGrain = () => {
    const audit = auditCustomGrainForExport(customGrainInput);
    if (audit.openCaseDetectedAndFlushed) {
      setCustomGrainInput(audit.sanitizedTextForPersistence);
    }
    setGrainSavedAt(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
  };

  const grainAudit = useMemo(
    () => auditCustomGrainForExport(customGrainInput),
    [customGrainInput],
  );

  const attorneyTriage = useMemo(
    () => detectImmediateAttorneyUrgency(checkinMessage),
    [checkinMessage],
  );

  // Part 2 of Kirk's Master Plan: 3 Goals + 3 Biggest Frictions -> Rowdy Melon Name & Air-Gapped Anonymity
  const [threeGoalsInput, setThreeGoalsInput] = useState<string[]>([
    "Protect NCAA football scholarship & draft eligibility",
    "Resolve pending court date cleanly with counsel",
    "Keep full anonymity on job & internship boards",
  ]);
  const [threeFrictionsInput, setThreeFrictionsInput] = useState<string[]>([
    "Public name search or roster leak could cost a draft spot",
    "High anxiety after Friday night DUI / citation",
    "Tight athletic & class schedule around legal meetings",
  ]);
  const [photoBlurred, setPhotoBlurred] = useState(true);

  const melonProfile = useMemo(
    () =>
      generateRowdyMelonName({
        goals: threeGoalsInput,
        frictions: threeFrictionsInput,
        photoBlurred,
      }),
    [photoBlurred, threeFrictionsInput, threeGoalsInput],
  );

  const membraneBoundaryAudit = useMemo(
    () =>
      enforceMembraneExportBoundary(
        privacyScopes.map((s) => ({
          id: s.id,
          label: s.label,
          category: s.category,
          disposition: s.disposition,
          description: s.description,
        })),
      ),
    [privacyScopes],
  );

  const handleRequestRemoval = (findingId: string) => {
    setScanFindings((prev) =>
      prev.map((item) =>
        item.id === findingId
          ? { ...item, removalStatus: "removal_requested" }
          : item,
      ),
    );
  };

  const handleEraseSessionScan = () => {
    setIdentityConfirmedForScan(false);
    setScanConfirmed(false);
  };

  const removalRequestedCount = scanFindings.filter(
    (f) => f.removalStatus !== "detected",
  ).length;

  return (
    <section
      aria-label="Three-Column Privacy Membrane & Record Comparison Dashboard"
      className="space-y-6"
    >
      {/* Sparky Interview Context Sheet Download, 3 Goals / 3 Frictions, Billing Reminder & Doorways Hub */}
      <div className="rounded-2xl border border-[#00FF41]/50 bg-gradient-to-br from-[#0d1910] via-[#0b120d] to-[#090d0a] p-5 shadow-xl">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="font-mono text-xs font-extrabold uppercase tracking-widest text-[#00FF41]">
              ✓ SPARKY INTERVIEW CONTEXT SHEET &amp; LAUNCH DOORWAYS
            </span>
            <h3 className="mt-1 text-lg font-extrabold text-white sm:text-xl">
              {livingContext?.subjectName
                ? `${livingContext.subjectName}'s Context Sheet, 3 Goals, 3 Friction Points & Discrepancies`
                : "Your New Context Sheet, 3 Goals, 3 Friction Points & Doorways"}
            </h3>
            <p className="mt-1 text-xs text-zinc-300">
              💳 <strong>Billing Status:</strong> First 30 Days Free ($0 today) · We email you a
              reminder before renewal (
              {livingContext
                ? new Date(livingContext.billingPromise.reminderDateIso).toLocaleDateString()
                : "Day 27"}
              ) · <strong>No credit card gathered until the day of billing renewal.</strong>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {livingContext ? (
              <button
                type="button"
                onClick={handleDownloadLivingContextTxt}
                className="rounded-xl bg-[#00FF41] px-4 py-2 font-mono text-xs font-extrabold uppercase tracking-wider text-black shadow-[0_0_20px_rgba(0,255,65,0.3)] hover:bg-[#39ff14]"
              >
                ⬇ Download My Context Sheet &amp; Letter (.txt)
              </button>
            ) : null}
            <Link
              href="/interview"
              className="rounded-xl border border-[#00FF41]/40 bg-[#00FF41]/10 px-3.5 py-2 font-mono text-xs font-bold text-[#00FF41] hover:bg-[#00FF41]/20"
            >
              {livingContext ? "Edit Interview & Context Sheet →" : "Start Sparky Interview →"}
            </Link>
            <Link
              href="/employment"
              className="rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 font-mono text-xs font-bold text-white hover:bg-white/15"
            >
              Employment &amp; Resume Upload (Old Resumes OK!) →
            </Link>
          </div>
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <div className="rounded-xl border border-emerald-500/30 bg-black/40 p-3.5">
            <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#00FF41]">
              Your 3 Goals (90-Day Targets)
            </p>
            <ol className="mt-1.5 space-y-1 text-xs text-zinc-200">
              {threeGoalsInput.map((g, i) => (
                <li key={i}>
                  <strong className="text-[#00FF41]">{i + 1}.</strong> {g}
                </li>
              ))}
            </ol>
          </div>
          <div className="rounded-xl border border-amber-500/30 bg-black/40 p-3.5">
            <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-amber-300">
              Your 3 Friction Points / Obstacles
            </p>
            <ol className="mt-1.5 space-y-1 text-xs text-zinc-200">
              {threeFrictionsInput.map((f, i) => (
                <li key={i}>
                  <strong className="text-amber-300">{i + 1}.</strong> {f}
                </li>
              ))}
            </ol>
          </div>
          <div className="rounded-xl border border-cyan-500/30 bg-black/40 p-3.5">
            <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-cyan-300">
              Column 3 Discrepancy &amp; Letter Summary
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-200">
              {livingContext?.discrepancies?.[0]?.whatOfficialRecordShows ||
                "Public scrape findings compared against your actual disposition & verified progress. Letter ready to send or download."}
            </p>
          </div>
        </div>
      </div>

      {/* Top Banner: AI-Assisted, Human-Owned Charter & 1.0 Mythos Inference Live Bar */}
      <div className="rounded-2xl border border-[#00FF41]/30 bg-[#111811] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#00FF41]">
              YOUR STORY, SIDE BY SIDE · AI-ASSISTED, HUMAN-OWNED
            </p>
            <h2 className="mt-1 text-xl font-bold text-white sm:text-2xl">
              What you told Sparky, what anyone can find, and what&apos;s actually on your record.
            </h2>
            <p className="mt-1 text-xs text-[#9aab9a]">
              You pick what goes out. Unsure means private. FM scores opportunities for you—never
              ranks or reports you to institutions (Non-CRA / FCRA-Safe Posture).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-[#00FF41]/40 bg-[#00FF41]/10 px-3 py-1 font-mono text-xs font-semibold text-[#00FF41]">
              Main DB: Recovery Vault Isolated
            </span>
            <Link
              href="/inference-test"
              className="rounded-full border border-[#FFD046]/40 bg-[#FFD046]/10 px-3 py-1 font-mono text-xs font-semibold text-[#FFD046] hover:bg-[#FFD046]/20"
            >
              Open 1.0 Inference Harness →
            </Link>
          </div>
        </div>

        {/* Interconnected 1.0 Mythos Live Check-In & Disambiguation Bar */}
        <div className="mt-5 rounded-xl border border-[#1e2a1e] bg-[#0a0f0a] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
            <span className="font-bold text-[#00FF41]">
              1.0 INFERENCE ENGINE → {liveInference.activeCoach.name.toUpperCase()} (
              {liveInference.activeCoach.empathyWeight}/
              {liveInference.activeCoach.directnessWeight})
            </span>
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#9aab9a]">
              <span>
                Confidence: <strong className="text-white">{liveInference.disambiguation.confidence}</strong>
              </span>
              <span>
                Risk: <strong className={liveInference.riskScore > 70 ? "text-red-400" : "text-[#00FF41]"}>{liveInference.riskScore}/100</strong>
              </span>
              <span>
                Score Fencing:{" "}
                <strong className="text-[#FFD046]">
                  {liveInference.activeUseProtocol.fencedFromFMScore
                    ? "ACTIVE (SCORE PROTECTED)"
                    : "CLEAN PASS"}
                </strong>
              </span>
            </div>
          </div>

          <div className="mt-3 flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              value={checkinMessage}
              onChange={(e) => setCheckinMessage(e.currentTarget.value)}
              placeholder="Tell Sparky/Nikola what's happening today (e.g. 'on paper', 'check the box', 'had a slip')..."
              className="flex-1 rounded-xl border border-[#2a3a2a] bg-[#111811] px-3.5 py-2.5 text-xs text-white focus:border-[#00FF41] focus:outline-none"
            />
            <button
              type="button"
              onClick={handlePushInferenceToColumn1}
              className="shrink-0 rounded-xl bg-[#00FF41] px-4 py-2.5 font-mono text-xs font-black uppercase tracking-wider text-[#0a0f0a] transition hover:brightness-110"
            >
              Sync to Column 1 Membrane →
            </button>
          </div>

          <div className="mt-3 rounded-lg border border-[#1e2a1e] bg-[#111811] p-3 text-xs">
            <p className="font-mono text-[11px] font-bold text-[#00FF41]">
              [AI Coaching Assistant · {liveInference.coachResponse.headline}]
            </p>
            <p className="mt-1 text-[#c8d4c8]">{liveInference.coachResponse.body}</p>
            {liveInference.coachResponse.followUpQuestion && (
              <p className="mt-1.5 font-medium text-[#FFD046]">
                → {liveInference.coachResponse.followUpQuestion}
              </p>
            )}
          </div>

          {/* Immediate Attorney Triage Alert & Pending Charge Placeholder (Auto-Flushed) */}
          {attorneyTriage.requiresImmediateAttorney && (
            <div className="mt-3 rounded-xl border border-red-500/50 bg-red-950/30 p-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono">
                <span className="font-bold uppercase tracking-wider text-red-300">
                  🚨 IMMEDIATE ATTORNEY COUNSEL REQUIRED · INPUT AUTO-FLUSHED
                </span>
                <span className="rounded bg-amber-400/20 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                  0 CASE FACTS STORED
                </span>
              </div>
              <p className="mt-2 leading-relaxed text-red-100">
                {attorneyTriage.attorneyDirective}
              </p>
              {attorneyTriage.dashboardPlaceholder && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-400/30 bg-black/50 px-3 py-2 font-mono text-[11px] text-amber-300">
                  <span>
                    📌 Dashboard Placeholder Set: {attorneyTriage.dashboardPlaceholder.label}
                  </span>
                  <button
                    type="button"
                    onClick={() => setCheckinMessage("")}
                    className="rounded bg-red-500/20 px-2.5 py-1 text-[10px] font-bold uppercase text-white hover:bg-red-500/35"
                  >
                    Flush Input Now ×
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* PART 2 MASTER PLAN: 3 GOALS + 3 FRICTIONS -> ROWDY MELON NAME & AIR-GAPPED ANONYMITY */}
        <div className="mt-4 rounded-xl border border-[#00FF41]/30 bg-[#0a0f0a] p-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1e2a1e] pb-3.5">
            <div className="flex items-center gap-3">
              <div
                className={`flex h-11 w-11 items-center justify-center rounded-full border border-[#00FF41]/50 bg-[#111d11] text-lg ${
                  photoBlurred ? "blur-[3px] select-none" : ""
                }`}
                title={photoBlurred ? "Photo Blurred (Air-Gapped)" : "Photo Visible"}
              >
                🍉
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#00FF41]">
                    PUBLIC JOB-BOARD HANDLE (AIR-GAPPED)
                  </span>
                  <span className="rounded bg-[#FFD046]/15 px-2 py-0.5 font-mono text-[10px] font-bold text-[#FFD046]">
                    {melonProfile.archetypeBadge}
                  </span>
                </div>
                <p className="mt-0.5 text-lg font-black text-white">
                  {melonProfile.melonName}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setPhotoBlurred((prev) => !prev)}
                className={`rounded-lg border px-3 py-1.5 font-mono text-[11px] font-bold uppercase transition ${
                  photoBlurred
                    ? "border-[#00FF41] bg-[#00FF41]/15 text-[#00FF41]"
                    : "border-[#2a3a2a] bg-[#111811] text-[#9aab9a]"
                }`}
              >
                {photoBlurred ? "Photo Blur: ON (Anonymous)" : "Photo Blur: OFF"}
              </button>
              <button
                type="button"
                onClick={() =>
                  setCheckinMessage(
                    "Got arrested Friday alcohol ticket but I hit someone too and I don't know if they will catch on to that.",
                  )
                }
                className="rounded-lg border border-amber-400/40 bg-amber-400/10 px-3 py-1.5 font-mono text-[11px] font-bold uppercase text-amber-300 hover:bg-amber-400/20"
              >
                Test Open-Case Attorney Trigger
              </button>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#00FF41]">
                3 Stated Goals (Drives Melon Name &amp; Manifold Alignment)
              </p>
              <div className="mt-1.5 space-y-1.5">
                {threeGoalsInput.map((goal, idx) => (
                  <input
                    key={`goal-${idx}`}
                    type="text"
                    value={goal}
                    onChange={(e) => {
                      const val = e.currentTarget.value;
                      setThreeGoalsInput((prev) =>
                        prev.map((item, i) => (i === idx ? val : item)),
                      );
                    }}
                    className="w-full rounded-lg border border-[#1e2a1e] bg-[#111811] px-2.5 py-1.5 text-xs text-white"
                  />
                ))}
              </div>
            </div>

            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#FFD046]">
                3 Biggest Frictions (Air-Gapped From Employers)
              </p>
              <div className="mt-1.5 space-y-1.5">
                {threeFrictionsInput.map((friction, idx) => (
                  <input
                    key={`friction-${idx}`}
                    type="text"
                    value={friction}
                    onChange={(e) => {
                      const val = e.currentTarget.value;
                      setThreeFrictionsInput((prev) =>
                        prev.map((item, i) => (i === idx ? val : item)),
                      );
                    }}
                    className="w-full rounded-lg border border-[#1e2a1e] bg-[#111811] px-2.5 py-1.5 text-xs text-white"
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Three-Column Grid */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* COLUMN 1: WHAT YOU TOLD SPARKY */}
        <article className="flex flex-col justify-between rounded-2xl border border-[#1e2a1e] bg-[#111811] p-5 sm:p-6">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-md bg-[#00FF41]/15 px-2.5 py-1 font-mono text-xs font-bold text-[#00FF41]">
                1 · WHAT YOU TOLD SPARKY
              </span>
              <span className="font-mono text-[11px] text-[#9aab9a]">
                Unsure = Private
              </span>
            </div>

            <h3 className="mt-3 text-xl font-bold text-white">
              Choose What You&apos;re Comfortable Sharing
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#9aab9a]">
              Every signal is tagged by evidence class (`SELF_REPORT`, `OBSERVED`, `INFERENCE`).
              Anything marked <strong>Private</strong> or <strong>Unsure</strong> never leaves your
              vault.
            </p>

            {/* Privacy Scopes */}
            <div className="mt-5 space-y-3">
              {privacyScopes.map((scope) => {
                const isShared = scope.disposition === "shared";
                const isUnsure = scope.disposition === "unsure_private";
                return (
                  <div
                    key={scope.id}
                    className="rounded-xl border border-[#1e2a1e] bg-[#0a0f0a] p-3.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-white">{scope.label}</p>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-block rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                              scope.category === "recovery_core"
                                ? "bg-red-500/15 text-red-300"
                                : "bg-[#00FF41]/15 text-[#00FF41]"
                            }`}
                          >
                            {scope.category === "recovery_core"
                              ? "Recovery Vault"
                              : "Employment Signal"}
                          </span>
                          <span className="rounded border border-white/10 px-1.5 py-0.5 font-mono text-[9px] uppercase text-[#9aab9a]">
                            {scope.evidenceClass}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCycleDisposition(scope.id)}
                        className={`shrink-0 rounded-full px-3 py-1 font-mono text-[11px] font-bold uppercase transition ${
                          isShared
                            ? "bg-[#00FF41] text-[#0a0f0a]"
                            : isUnsure
                              ? "border border-[#FFD046]/50 bg-[#FFD046]/15 text-[#FFD046]"
                              : "border border-[#2a3a2a] bg-[#162016] text-[#9aab9a]"
                        }`}
                      >
                        {isShared
                          ? "Shared"
                          : isUnsure
                            ? "Unsure (Private)"
                            : "Private"}
                      </button>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[#8a9a8a]">
                      {scope.description}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Custom Grain Input */}
            <div className="mt-5 border-t border-[#1e2a1e] pt-4">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="sparky-custom-grain"
                  className="text-xs font-semibold uppercase tracking-wider text-[#00FF41]"
                >
                  First-Person Approved Wording (Human-Owned)
                </label>
                {grainSavedAt && (
                  <span className="font-mono text-[11px] text-[#00FF41]">
                    Saved {grainSavedAt}
                  </span>
                )}
              </div>

              <div className="mt-2 flex flex-wrap gap-1.5">
                {(
                  [
                    { id: "minimal", label: "Minimal Grain" },
                    { id: "neutral_factual", label: "Neutral Factual" },
                    { id: "custom_grain", label: "Custom Grain" },
                  ] as const
                ).map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setGrainPreset(preset.id);
                      if (preset.id === "minimal") {
                        setCustomGrainInput(
                          "Available immediately for full-time work with verified reliability and transportation.",
                        );
                      } else if (preset.id === "neutral_factual") {
                        setCustomGrainInput(
                          "I experienced a brief work disruption that is resolved. My schedule is stable, my transportation is locked in, and I am ready for full-time shift work immediately.",
                        );
                      }
                    }}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                      grainPreset === preset.id
                        ? "border border-[#00FF41]/40 bg-[#00FF41]/20 text-[#00FF41]"
                        : "border border-[#2a3a2a] bg-[#0a0f0a] text-[#9aab9a]"
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <textarea
                id="sparky-custom-grain"
                rows={3}
                value={customGrainInput}
                onChange={(e) => {
                  setGrainPreset("custom_grain");
                  setCustomGrainInput(e.target.value);
                }}
                className="mt-2.5 w-full rounded-xl border border-[#2a3a2a] bg-[#0a0f0a] p-3 text-xs leading-relaxed text-white focus:border-[#00FF41] focus:outline-none"
                placeholder="Write the exact factual wording you approve for employment use..."
              />

              {grainAudit.sparkyGuidance && (
                <p className="mt-2 rounded-lg border border-[#FFD046]/40 bg-[#FFD046]/10 p-2.5 text-[11px] leading-relaxed text-[#FFD046]">
                  {grainAudit.sparkyGuidance}
                </p>
              )}

              <div className="mt-2.5 flex items-center justify-between font-mono text-[10px] text-[#7a8a7a]">
                <span>
                  Boundary Pass: {membraneBoundaryAudit.approvedForExternalExport.length} approved ·{" "}
                  {membraneBoundaryAudit.blockedSignals.length} locked/flushed
                </span>
                <span className="text-[#00FF41]">Warrant-Safe Flush Active</span>
              </div>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={handleSaveCustomGrain}
              className="w-full rounded-xl bg-[#00FF41] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-[#0a0f0a] transition hover:brightness-110"
            >
              Lock Approved First-Person Grain
            </button>
          </div>
        </article>

        {/* COLUMN 2: WHAT'S OUT THERE */}
        <article className="flex flex-col justify-between rounded-2xl border border-[#1e2a1e] bg-[#111811] p-5 sm:p-6">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-md bg-[#FFD046]/15 px-2.5 py-1 font-mono text-xs font-bold text-[#FFD046]">
                2 · WHAT&apos;S OUT THERE
              </span>
              <span className="font-mono text-[11px] text-[#FFD046]">
                {identityConfirmedForScan
                  ? `${removalRequestedCount}/${scanFindings.length} Removals Queued`
                  : "Nothing Scanned Yet"}
              </span>
            </div>

            <h3 className="mt-3 text-xl font-bold text-white">
              A Scan of What Someone Could Find About Your Name
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#9aab9a]">
              We only scan your own name, after you confirm it&apos;s you. We keep the results for
              this session and erase them when you finish.
            </p>

            {!identityConfirmedForScan ? (
              <div className="mt-6 rounded-xl border border-dashed border-[#2a3a2a] bg-[#0a0f0a] p-6 text-center">
                <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#FFD046]">
                  Nothing Scanned Yet
                </p>
                <p className="mt-2 text-xs leading-relaxed text-[#9aab9a]">
                  Confirm this is you. We&apos;ll search public sources for your name only, keep
                  results solely for this session, and erase them when you finish.
                </p>
                <button
                  type="button"
                  onClick={() => setIdentityConfirmedForScan(true)}
                  className="mt-5 w-full rounded-xl bg-[#FFD046] px-4 py-2.5 text-xs font-black uppercase tracking-wider text-[#0a0f0a] transition hover:brightness-110"
                >
                  Confirm This Is Me &amp; Run Session Scan →
                </button>
              </div>
            ) : (
              <div className="mt-5 space-y-3">
                {scanFindings.map((finding) => {
                  const isRequested = finding.removalStatus !== "detected";
                  return (
                    <div
                      key={finding.id}
                      className="rounded-xl border border-[#1e2a1e] bg-[#0a0f0a] p-3.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-white">
                            {finding.sourceName}
                          </p>
                          <span className="font-mono text-[10px] uppercase text-[#7a8a7a]">
                            {finding.sourceType.replace(/_/g, " ")} · [OBSERVED PUBLIC INDEX]
                          </span>
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                            isRequested
                              ? "bg-[#00FF41]/15 text-[#00FF41]"
                              : "bg-[#FFD046]/15 text-[#FFD046]"
                          }`}
                        >
                          {isRequested ? "Removal Queued" : "Publicly Indexed"}
                        </span>
                      </div>

                      <p className="mt-2 text-xs leading-relaxed text-[#9aab9a]">
                        {finding.snippet}
                      </p>

                      <div className="mt-3 flex items-center justify-end">
                        <button
                          type="button"
                          disabled={isRequested}
                          onClick={() => handleRequestRemoval(finding.id)}
                          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                            isRequested
                              ? "cursor-default border border-[#1e2a1e] bg-[#111811] text-[#5a6a5a]"
                              : "border border-[#FFD046]/40 bg-[#FFD046]/10 text-[#FFD046] hover:bg-[#FFD046]/20"
                          }`}
                        >
                          {isRequested
                            ? "✓ Removal Request Logged"
                            : "Request Takedown / Opt-Out"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="mt-5 space-y-2 border-t border-[#1e2a1e] pt-4">
            {identityConfirmedForScan && (
              <>
                <button
                  type="button"
                  onClick={() => setScanConfirmed((prev) => !prev)}
                  className={`w-full rounded-xl px-4 py-2.5 text-xs font-bold uppercase tracking-wider transition ${
                    scanConfirmed
                      ? "border border-[#00FF41]/40 bg-[#00FF41]/15 text-[#00FF41]"
                      : "bg-[#00FF41] text-[#0a0f0a] hover:brightness-110"
                  }`}
                >
                  {scanConfirmed
                    ? "✓ Column 3 Comparison Unlocked"
                    : "Compare Against Your Official Record (Column 3) →"}
                </button>
                <button
                  type="button"
                  onClick={handleEraseSessionScan}
                  className="w-full rounded-xl border border-[#2a3a2a] bg-[#0a0f0a] px-4 py-2 text-[11px] font-semibold text-[#8a9a8a] hover:text-white"
                >
                  Erase Session Scan Results Now
                </button>
              </>
            )}

            {/* TWO-HOP AIR-GAPPED GDRIVE SCRAPER & PLACEMENT BRIDGE (BS4 -> kinloaslate@gmail.com -> Primary GDrive) */}
            {(() => {
              const sampleKinloaManifest = buildKinloaStagingManifest({
                manifestId: "ut-docket-2026-11-21",
                userAgent: "FelonsMelonPublicRecordBot/2.0 (+https://felonsmelon.com)",
                rateLimitMs: 1500,
                respectRobots: true,
                commercialUseAllowedBySourceTos: true,
                scrapedAtIso: "2026-11-21T12:00:00Z",
                items: [
                  {
                    itemId: "bs4-ut-cit-1042",
                    sourceId: "src-utah-public-calendar",
                    sourceUrl: "https://www.utcourts.gov/en/court-records-publications.html",
                    jurisdiction: "UT",
                    docketOrCitationRef: "UT-26-CT-1042",
                    extractedTitle: "Utah County Public Citation Calendar",
                    extractedDispositionText: "Dismissed Without Prejudice",
                    eventDateIso: "2018-05-14",
                    offenseClassText: "Class B Misdemeanor Citation",
                    rawHtmlSnippet: "<tr data-docket-ref='UT-26-CT-1042'>Dismissed</tr>",
                    containsHarvestedThirdPartyEmail: false,
                    recommendedFreeKitCode: "FK2",
                    placementTarget: "STEP_1_FREE_KIT_OUTREACH_QUEUE",
                  },
                ],
              });
              const hop2 = promoteKinloaStagingToPrimaryDrive(
                sampleKinloaManifest,
                "2026-11-21T12:05:00Z",
              );

              return (
                <div className="mt-3 rounded-xl border border-[#FFD046]/30 bg-[#0a0f0a] p-3 text-[11px]">
                  <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                    <span className="font-bold uppercase text-[#FFD046]">
                      2-HOP BS4 GDRIVE BRIDGE
                    </span>
                    <span className="text-[#00FF41]">
                      {hop2.ok ? "✓ HOP 2 PROMOTED" : "QUARANTINED"}
                    </span>
                  </div>
                  <p className="mt-1 text-[#c8d4c8]">
                    <strong>Hop 1 (BS4):</strong>{" "}
                    <code className="text-[#FFD046]">{KINLOA_STAGING_ACCOUNT}</code> (
                    <code>{KINLOA_STAGING_FOLDER}</code>)
                  </p>
                  <p className="mt-0.5 text-[#c8d4c8]">
                    <strong>Hop 2 (Placement):</strong>{" "}
                    <code className="text-[#00FF41]">{KIRK_PRIMARY_PLACEMENT_FOLDER}</code>
                  </p>
                  <p className="mt-1 font-mono text-[10px] text-[#7a8a7a]">
                    SHA-256: {sampleKinloaManifest.payloadSha256.slice(0, 16)}… · Rate:{" "}
                    {sampleKinloaManifest.rateLimitMs}ms · Kit:{" "}
                    {hop2.placementBundle?.approvedItems[0]?.recommendedFreeKitCode ?? "FK2"}
                  </p>
                </div>
              );
            })()}
          </div>
        </article>

        {/* COLUMN 3: WHAT'S ON YOUR RECORD (LOCKED UNTIL SCAN CONFIRMED) */}
        <article className="relative flex flex-col justify-between rounded-2xl border border-[#1e2a1e] bg-[#111811] p-5 sm:p-6">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-md bg-[#00FF41]/15 px-2.5 py-1 font-mono text-xs font-bold text-[#00FF41]">
                3 · WHAT&apos;S ON YOUR RECORD
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                  scanConfirmed
                    ? "bg-[#00FF41]/15 text-[#00FF41]"
                    : "bg-red-500/15 text-red-300"
                }`}
              >
                {scanConfirmed ? "Unlocked · Never Sent Externally" : "Locked Until Scan Run"}
              </span>
            </div>

            <h3 className="mt-3 text-xl font-bold text-white">
              Your Official Record, Compared to Columns 1 &amp; 2
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#9aab9a]">
              You request your own record from the state and line it up here.{" "}
              <strong className="text-white">
                Your record is never sent to employers or landlords.
              </strong>
            </p>

            {!scanConfirmed ? (
              <div className="mt-6 flex flex-col items-center justify-center rounded-xl border border-dashed border-[#2a3a2a] bg-[#0a0f0a] p-6 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#FFD046]/40 bg-[#FFD046]/10 text-lg text-[#FFD046]">
                  🔒
                </div>
                <p className="mt-3 text-sm font-bold text-white">
                  Locked Until You Run a Scan
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-[#8a9a8a]">
                  Confirm your identity in Column 2 first, then unlock Column 3 to line up your
                  official record and view your Pretrial Economic Pressure Index (PEPI).
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setIdentityConfirmedForScan(true);
                    setScanConfirmed(true);
                  }}
                  className="mt-5 rounded-xl bg-[#00FF41] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#0a0f0a] transition hover:brightness-110"
                >
                  Confirm &amp; Unlock Column 3
                </button>
              </div>
            ) : (
              <div className="mt-5 space-y-3">
                {/* Transparent Pretrial Economic Pressure Index (PEPI) Card */}
                <div className="rounded-xl border border-[#FFD046]/35 bg-[#0a0f0a] p-3.5">
                  <div className="flex items-center justify-between font-mono text-xs">
                    <span className="font-bold text-[#FFD046]">
                      PRETRIAL ECONOMIC PRESSURE INDEX (PEPI)
                    </span>
                    <span className="font-bold text-[#00FF41]">{pepi.overallIndex}/100</span>
                  </div>
                  <p className="mt-1 text-[11px] text-[#c8d4c8]">
                    <strong>Deal Clock Proxy:</strong>{" "}
                    {pepi.takeDealToGetOutProxy
                      ? "14d pretrial detention + same-day plea release (+23pp plea probability benchmark, Koppel et al.)"
                      : "No detention coercion proxy"}
                  </p>
                  <p className="mt-1 font-mono text-[10px] text-[#7a8a7a]">
                    [CAUSAL_ESTIMATE + OBSERVED TIMESTAMPS] · Auditable Provenance
                  </p>
                </div>

                {OFFICIAL_RECORD_ENTRIES.map((entry) => (
                  <div
                    key={entry.id}
                    className="rounded-xl border border-[#00FF41]/30 bg-[#0a0f0a] p-3.5"
                  >
                    <p className="font-mono text-xs font-bold text-[#00FF41]">
                      {entry.docketOrCaseRef}
                    </p>
                    <div className="mt-2 grid gap-2 text-xs">
                      <div className="rounded-lg border border-[#1e2a1e] bg-[#111811] p-2.5">
                        <span className="font-semibold text-white">Official Record [OBSERVED]: </span>
                        <span className="text-[#00FF41]">{entry.officialClassification}</span>
                      </div>
                      <div className="rounded-lg border border-[#1e2a1e] bg-[#111811] p-2.5">
                        <span className="font-semibold text-white">Scraper Claim: </span>
                        <span className="text-[#FFD046]">{entry.publicScraperClaim}</span>
                      </div>
                    </div>
                    <p className="mt-2.5 text-xs leading-relaxed text-[#b8c6b8]">
                      {entry.discrepancyNote}
                    </p>
                    <p className="mt-2 font-mono text-[11px] text-[#00FF41]">
                      → {entry.expungementOrReliefCheck}
                    </p>
                  </div>
                ))}

                {/* LIVE RECORD FLOW A-H ENGINE (fm-record-filter.ts + fm-record-columns.ts + fm-path.ts) */}
                <div className="rounded-xl border border-[#00FF41]/40 bg-[#0a0f0a] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#00FF41]">
                        RECORD FLOW A–H · 15 U.S.C. § 1681c ENGINE
                      </span>
                      <p className="mt-0.5 text-xs font-bold text-white">
                        7-Year Non-Conviction Shield &amp; $75k FCRA Salary Rule
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setExpectedAnnualSalary(52000)}
                        className={`rounded-lg px-2.5 py-1 font-mono text-[10px] font-bold transition ${
                          expectedAnnualSalary < FCRA_HIGH_SALARY_THRESHOLD
                            ? "bg-[#00FF41] text-[#0a0f0a]"
                            : "border border-[#2a3a2a] bg-[#111811] text-[#8a9a8a]"
                        }`}
                      >
                        &lt;$75k Role ($52k)
                      </button>
                      <button
                        type="button"
                        onClick={() => setExpectedAnnualSalary(85000)}
                        className={`rounded-lg px-2.5 py-1 font-mono text-[10px] font-bold transition ${
                          expectedAnnualSalary >= FCRA_HIGH_SALARY_THRESHOLD
                            ? "bg-[#FFD046] text-[#0a0f0a]"
                            : "border border-[#2a3a2a] bg-[#111811] text-[#8a9a8a]"
                        }`}
                      >
                        $75k+ Exemption ($85k)
                      </button>
                    </div>
                  </div>

                  <div className="mt-2.5 flex flex-wrap gap-2 font-mono text-[10px]">
                    <span className="rounded bg-[#111811] px-2 py-0.5 text-[#00FF41]">
                      Shielded / Unreportable: {recordFlowOutput.view.unreportableCount}/
                      {recordFlowOutput.view.total}
                    </span>
                    <span className="rounded bg-[#111811] px-2 py-0.5 text-[#FFD046]">
                      Reportable at ${expectedAnnualSalary.toLocaleString()}:{" "}
                      {recordFlowOutput.view.reportableCount}/{recordFlowOutput.view.total}
                    </span>
                    <span className="rounded bg-[#111811] px-2 py-0.5 text-[#9aab9a]">
                      Non-Public / Sealed: {recordFlowOutput.view.nonPublicCount}
                    </span>
                  </div>

                  <div className="mt-3 space-y-2.5">
                    {recordFlowOutput.view.rows.map((row) => (
                      <div
                        key={row.id}
                        className="rounded-lg border border-[#1e2a1e] bg-[#111811] p-2.5 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className="font-mono text-[11px] font-bold text-white">
                            #{row.index} · {row.bucket} ({row.visibility})
                          </span>
                          <span
                            className={`rounded px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                              row.reportable
                                ? "bg-[#FFD046]/15 text-[#FFD046]"
                                : "bg-[#00FF41]/15 text-[#00FF41]"
                            }`}
                          >
                            {row.reportable ? "FCRA Reportable" : "Shielded · Unreportable"}
                          </span>
                        </div>
                        <p className="mt-1 font-mono text-[11px] text-[#c8d4c8]">
                          {row.summary}
                        </p>
                        <p className="mt-1 text-[11px] leading-relaxed text-[#9aab9a]">
                          {row.reportableReason}
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#1e2a1e] pt-1.5 font-mono text-[10px] text-[#7a8a7a]">
                          <span>Source: {row.sourceId ?? "[REVIEW: no source]"}</span>
                          <span className="text-[#00FF41]">
                            Expungement Ref: {row.expungement.note}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Stage E: Validated User Path & Cite-Or-Refuse Statutes (fm-path.ts) */}
                  <div className="mt-3 rounded-lg border border-[#1e2a1e] bg-[#111811] p-2.5">
                    <div className="flex items-center justify-between font-mono text-[10px]">
                      <span className="font-bold text-[#00FF41]">
                        STAGE E · VALIDATED ROUTE ({recordFlowOutput.userPath.lane.toUpperCase()})
                      </span>
                      <span className="text-[#00FF41]">
                        {recordFlowOutput.validation.ok
                          ? `✓ ${recordFlowOutput.validation.citationCount} Verified Citations · 0 UPL Violations`
                          : "Validation Error"}
                      </span>
                    </div>
                    <div className="mt-2 space-y-1.5">
                      {recordFlowOutput.userPath.items.map((item) => (
                        <div
                          key={item.id}
                          className="rounded border border-[#1e2a1e] bg-[#0a0f0a] p-2 text-[11px]"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-white">{item.title}</span>
                            <a
                              href={item.citation.url}
                              target="_blank"
                              rel="noreferrer"
                              className="font-mono text-[10px] text-[#00FF41] underline"
                            >
                              [{item.citation.sourceId}]
                            </a>
                          </div>
                          <p className="mt-0.5 text-[10px] text-[#9aab9a]">{item.detail}</p>
                        </div>
                      ))}
                    </div>
                    <p className="mt-2 font-mono text-[10px] leading-relaxed text-[#7a8a7a]">
                      {NOT_LEGAL_ADVICE}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="mt-5 border-t border-[#1e2a1e] pt-4">
            <Link
              href="/app/dossier"
              className="block w-full rounded-xl border border-[#c9a84c]/40 bg-[#c9a84c]/10 px-4 py-2.5 text-center text-xs font-bold uppercase tracking-wider text-[#c9a84c] transition hover:bg-[#c9a84c]/20"
            >
              Export User-Owned Proof Dossier (HTML / PDF) →
            </Link>
          </div>
        </article>
      </div>

      {/* CUT-AND-DRY BILLING SYSTEM: $0 Free | $19.95 Full Rate | $9.98 Earned Rate */}
      <div className="rounded-2xl border border-[#1e2a1e] bg-[#111811] p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#1e2a1e] pb-5">
          <div>
            <p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#00FF41]">
              CUT-AND-DRY BILLING · NO HIDDEN TIERS, NO LOCK-IN
            </p>
            <h3 className="mt-1 text-xl font-bold text-white sm:text-2xl">
              Start free ($0). Pay {pricing.basePriceFormatted}/mo to keep tracking. Cut it in half (
              {pricing.effectivePriceFormatted}/mo) by doing 1 module or bringing your own AI key.
            </h3>
          </div>

          <div className="rounded-xl border border-[#00FF41]/40 bg-[#0a0f0a] px-5 py-3 text-right font-mono">
            <span className="block text-[10px] uppercase text-[#7a8a7a]">Your Current Rate</span>
            <div className="mt-0.5 flex items-baseline justify-end gap-2">
              {pricing.qualifiesForDiscount && (
                <span className="text-sm text-[#6b7a6b] line-through">
                  {pricing.basePriceFormatted}
                </span>
              )}
              <span className="text-3xl font-black text-[#00FF41]">
                {pricing.effectivePriceFormatted}
              </span>
              <span className="text-xs text-[#9aab9a]">/mo</span>
            </div>
            <Link
              href="/kit"
              className="mt-1.5 inline-block text-[11px] font-bold text-[#FFD046] underline hover:text-white"
            >
              Or get Narrative Kit Direct ($79 one-time, no sub) →
            </Link>
          </div>
        </div>

        {/* 3 Cut-and-Dry Columns */}
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
          {/* 1. Free Forever */}
          <div className="rounded-xl border border-[#1e2a1e] bg-[#0a0f0a] p-5">
            <span className="font-mono text-xs font-bold uppercase text-[#9aab9a]">
              1. FREE, ALWAYS ($0.00)
            </span>
            <p className="mt-2 text-2xl font-black text-white">$0.00</p>
            <ul className="mt-3 space-y-1.5 text-xs text-[#c8d4c8]">
              <li>✓ Account &amp; Daily Check-Ins</li>
              <li>✓ Recovery &amp; Treatment Schedule Juggler</li>
              <li>✓ Start Your Narrative &amp; Browse Modules</li>
              <li>✓ No card required to sign up</li>
            </ul>
          </div>

          {/* 2. Monthly 50% Discount: Finish 1 Module */}
          <div
            className={`flex flex-col justify-between rounded-xl border p-5 transition ${
              cbtCompleted
                ? "border-[#00FF41] bg-[#00FF41]/10"
                : "border-[#1e2a1e] bg-[#0a0f0a]"
            }`}
          >
            <div>
              <span className="font-mono text-xs font-bold uppercase text-[#00FF41]">
                2. DO 1 MODULE = 50% OFF ($9.98/MO)
              </span>
              <p className="mt-2 text-lg font-bold text-white">
                Finish 1 Guided Module / Month
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#9aab9a]">
                Finish one module in a month and that month costs half ($9.98 instead of $19.95).
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={cbtCompleted}
              onClick={() => setCbtCompleted((prev) => !prev)}
              className={`mt-4 w-full rounded-xl px-4 py-2.5 font-mono text-xs font-bold uppercase transition ${
                cbtCompleted
                  ? "bg-[#00FF41] text-[#0a0f0a]"
                  : "border border-[#2a3a2a] bg-[#162016] text-white hover:border-[#00FF41]"
              }`}
            >
              {cbtCompleted ? "✓ Module Discount Active (-50%)" : "Apply Module Discount (-50%)"}
            </button>
          </div>

          {/* 3. Monthly 50% Discount: Bring Your Own AI Key (BYOK) */}
          <div
            className={`flex flex-col justify-between rounded-xl border p-5 transition ${
              byokEnabled
                ? "border-[#00FF41] bg-[#00FF41]/10"
                : "border-[#1e2a1e] bg-[#0a0f0a]"
            }`}
          >
            <div>
              <span className="font-mono text-xs font-bold uppercase text-[#FFD046]">
                3. BRING YOUR AI KEY = 50% OFF ($9.98/MO)
              </span>
              <p className="mt-2 text-lg font-bold text-white">
                Connect Your Own AI Key (BYOK)
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#9aab9a]">
                Run AI on your own Gemini, Anthropic, or OpenAI key and we pass half the cost back
                to you.
              </p>
              {byokEnabled && (
                <div className="mt-3 space-y-2">
                  <select
                    aria-label="Select AI key provider"
                    value={byokProvider}
                    onChange={(e) => setByokProvider(e.target.value as ByokProvider)}
                    className="w-full rounded-lg border border-[#2a3a2a] bg-[#111811] px-3 py-1.5 text-xs text-white"
                  >
                    <option value="gemini">Google Gemini</option>
                    <option value="anthropic">Anthropic</option>
                    <option value="openai">OpenAI</option>
                  </select>
                  <input
                    type="password"
                    value={byokApiKeyInput}
                    onChange={(e) => setByokApiKeyInput(e.target.value)}
                    placeholder="Paste API key (local browser vault)..."
                    className="w-full rounded-lg border border-[#2a3a2a] bg-[#111811] px-3 py-1.5 text-xs text-white"
                  />
                </div>
              )}
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={byokEnabled}
              onClick={() => setByokEnabled((prev) => !prev)}
              className={`mt-4 w-full rounded-xl px-4 py-2.5 font-mono text-xs font-bold uppercase transition ${
                byokEnabled
                  ? "bg-[#00FF41] text-[#0a0f0a]"
                  : "border border-[#2a3a2a] bg-[#162016] text-white hover:border-[#00FF41]"
              }`}
            >
              {byokEnabled ? "✓ BYOK Discount Active (-50%)" : "Connect AI Key (-50%)"}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
