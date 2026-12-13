import {
  detectImmediateAttorneyUrgency,
  generateRowdyMelonName,
} from "./membrane-boundary";

export type MembraneFact = {
  id: string;
  text: string;
  disposition: "use" | "private";
};

export type PublicScrapeFinding = {
  id: string;
  sourceType: "mugshot_site" | "court_docket" | "news_blotter" | "data_broker";
  sourceTitle: string;
  snippet: string;
  flaggedForTakedown: boolean;
  statusFlag: "SYNTHETIC_DEMO_PREVIEW" | "CONSENTED_DISCOVERY";
  isSyntheticDemo: boolean;
};

export const LIVING_INTERVIEW_STORAGE_KEY = "fm_living_interview_context_v1";
export const UPLOADED_RESUME_STORAGE_KEY = "fm_uploaded_resume_v1";

export type LivingInterviewDiscrepancy = {
  id: string;
  title: string;
  severity: "actionable_challenge" | "missing_positive_proof" | "clean_slate_shield";
  whatYouToldSparky: string;
  whatNetScrapeShows: string;
  whatOfficialRecordShows: string;
  recommendedAction: string;
};

export type LivingBillingPromise = {
  planName: string;
  todayChargeUsd: number;
  baseMonthlyUsd: number;
  earnedDiscountMonthlyUsd: number;
  cardGatheredToday: boolean;
  cardGatheredWhen: string;
  trialDays: number;
  startedAtIso: string;
  reminderDateIso: string;
  renewalDateIso: string;
  reminderEmail: string;
  reminderAgreed: boolean;
};

export type LivingResumeRecord = {
  fileName: string;
  uploadedAtIso: string;
  rawText: string;
  rebuiltPreview: string;
  isOldOrGapped: boolean;
};

export type LivingInterviewContextState = {
  version: 1;
  updatedAtIso: string;
  completed: boolean;
  subjectName: string;
  cityState: string;
  rowdyMelonHandle: string;
  /** Opening Mission Anchor ("If everything works, what does your life look like?") */
  missionStatement: string;
  /** Step 1: First question — what content (if any) they want cleared or kept private */
  contentToClearInput: string;
  selectedClearTags: string[];
  membraneFacts: MembraneFact[];
  /** Step 1/2: Net scrape results (Column 2) */
  scrapeCompleted: boolean;
  scrapeMode: "synthetic_demo_preview" | "consented_discovery" | "mock_verified" | "live";
  scrapeFindings: PublicScrapeFinding[];
  /** Step 2: Official record summary & Column 3 Differences / Discrepancies */
  officialRecordInput: string;
  openCaseFlushed: boolean;
  openCaseNotice: string | null;
  discrepancies: LivingInterviewDiscrepancy[];
  /** Step 3: 3 Goals */
  goals: [string, string, string];
  /** Step 4: 3 Friction Points / Obstacles */
  frictions: [string, string, string];
  /** Step 5: Letter destination + Email Sign-Up + Billing Renewal Reminder (no card today) */
  letterAudience: "Employer / Hiring Manager" | "Housing / Landlord" | "Judge / Court" | "Parole / Probation Officer";
  topSkillProof: string;
  deliveryEmail: string;
  sendCopyByEmail: boolean;
  downloadCopyToDevice: boolean;
  accountSignedUp: boolean;
  billingPromise: LivingBillingPromise;
  /** Generated narrative letter & context summary */
  generatedLetter: string;
  /** Optional uploaded resume from the Employment Doorway */
  resume: LivingResumeRecord | null;
};

export const MISSION_PROMPT_STARTERS = [
  "I want to be the father my daughter deserves.",
  "I want to own a construction company.",
  "I want to get my nursing license back.",
  "I want to sleep somewhere safe tonight.",
] as const;

export function extractMissionGoalsAndBlockers(missionStatement: string): {
  inferredGoals: string[];
  inferredObstacles: string[];
  openCaseFlushed: boolean;
  openCaseNotice: string | null;
} {
  const clean = missionStatement.trim();
  if (!clean) {
    return {
      inferredGoals: [],
      inferredObstacles: [],
      openCaseFlushed: false,
      openCaseNotice: null,
    };
  }

  const urgency = detectImmediateAttorneyUrgency(clean);
  if (urgency.requiresImmediateAttorney) {
    return {
      inferredGoals: [],
      inferredObstacles: [],
      openCaseFlushed: true,
      openCaseNotice: urgency.attorneyDirective,
    };
  }

  const lower = clean.toLowerCase();
  const goals: string[] = [];
  const obstacles: string[] = [];

  if (/\b(father|dad|mom|mother|daughter|son|kid|kids|child|family|parent|custody)\b/.test(lower)) {
    goals.push(
      "Maintain steady income & reliable housing to show up consistently for family",
      "Document verified compliance & clean milestones for custody / family trust",
    );
    obstacles.push(
      "Rebuilding consistent parenting schedule alongside supervision or work hours",
      "Explaining past record gap without shame in family or court settings",
    );
  }

  if (/\b(construction|company|business|contractor|trade|diesel|mechanic|shop|truck|cdl)\b/.test(lower)) {
    goals.push(
      "Secure steady trade income or subcontracting lane to capitalize equipment",
      "Separate background context from demonstrated craftsmanship and crew reliability",
    );
    obstacles.push(
      "Bonding, commercial insurance, or licensing checks triggered by prior record",
      "Upfront startup capital and organizing clean work history",
    );
  }

  if (/\b(nurse|nursing|license|credential|board|medical|reinstat|certificate|degree)\b/.test(lower)) {
    goals.push(
      "Compile board-ready proof of treatment completion, clean passes, and stability",
      "Establish transitional steady income while credential petition moves forward",
    );
    obstacles.push(
      "Professional licensing board review timelines and character-and-fitness disclosures",
      "Documenting rehabilitation clearly without oversharing private clinical notes",
    );
  }

  if (/\b(sleep|safe|tonight|shelter|housing|homeless|bed|roof|apartment|rent)\b/.test(lower)) {
    goals.push(
      "Lock in a safe, verified bed or transitional housing contact for tonight",
      "Assemble ID, income plan, and landlord stability packet within 7 days",
    );
    obstacles.push(
      "Immediate shelter / deposit cash barrier and background screening on leases",
      "Transportation & coordinating phone/document access right away",
    );
  }

  if (goals.length === 0) {
    goals.push(
      `Translate mission into steady work & stable daily structure (${clean.slice(0, 72)})`,
      "Build verifiable proof receipts and a clean narrative aligned with this mission",
      "Protect weekly recovery & supervision compliance blocks first",
    );
  }

  if (obstacles.length === 0) {
    obstacles.push(
      "Online background searches or record gaps overshadowing present readiness",
      "Balancing mandatory appointments/check-ins with full-time work hours",
    );
  }

  return {
    inferredGoals: goals.slice(0, 3),
    inferredObstacles: obstacles.slice(0, 3),
    openCaseFlushed: false,
    openCaseNotice: null,
  };
}

export function buildApprovedEvidenceLinesFromClearance(
  entries: Array<{
    badgeTitle: string;
    note: string;
    receiptHash: string;
    privacyScope: string;
    hoursLogged?: number | null;
    loggedAtIso?: string;
  }>,
): string[] {
  return entries
    .filter((entry) => entry.privacyScope === "employment_court_eligible")
    .slice(0, 5)
    .map((entry) => {
      const dateTag = entry.loggedAtIso ? `${entry.loggedAtIso.slice(0, 10)} · ` : "";
      const hrs = typeof entry.hoursLogged === "number" ? ` (${entry.hoursLogged} hrs)` : "";
      return `${dateTag}${entry.badgeTitle}${hrs}: ${entry.note} [Receipt ${entry.receiptHash.slice(0, 12)}]`;
    });
}

export const CLEAR_CONTENT_PRESET_TAGS = [
  "Old arrest / booking mugshot on scraper site",
  "Court docket missing dismissal or reduction",
  "Local news blotter or outdated article",
  "People-search data broker listing home address",
  "Supervision / treatment details (keep private)",
  "Employment gap during incarceration / recovery",
] as const;

export const GOAL_STARTER_CHIPS = [
  "Land stable fair-chance work paying $20+/hr",
  "Clear or contextualize outdated online background hits",
  "Secure stable, record-friendly housing",
  "Stay 100% compliant with treatment & court check-ins",
  "Rebuild an honest, modern resume from old work history",
  "Build a 90-day emergency savings buffer",
] as const;

export const FRICTION_STARTER_CHIPS = [
  "Anxiety about what shows up when employers Google my name",
  "Resume is years old or has a gap I need help framing",
  "Tight weekly schedule between court, PO, or treatment",
  "Background check shows original charge without my progress",
  "Need reliable transportation / shift flexibility",
  "Not sure how much of my story to share vs. keep private",
] as const;

export function buildBillingPromise(
  email: string,
  nowDate: Date = new Date(),
  reminderAgreed = true,
): LivingBillingPromise {
  const startedAtIso = nowDate.toISOString();
  const reminderDate = new Date(nowDate.getTime() + 27 * 24 * 60 * 60 * 1000);
  const renewalDate = new Date(nowDate.getTime() + 30 * 24 * 60 * 60 * 1000);

  return {
    planName: "Felon's Melon 30-Day Free Start (Earn-Your-Half-Off Eligible)",
    todayChargeUsd: 0,
    baseMonthlyUsd: 19.95,
    earnedDiscountMonthlyUsd: 9.98,
    cardGatheredToday: false,
    cardGatheredWhen:
      "Never gathered at sign-up. We email you a reminder before your free month ends and only ask for a card on the day of billing renewal if you choose to continue.",
    trialDays: 30,
    startedAtIso,
    reminderDateIso: reminderDate.toISOString(),
    renewalDateIso: renewalDate.toISOString(),
    reminderEmail: email.trim(),
    reminderAgreed,
  };
}

export function runNetScrapeForContext(
  _subjectName: string,
  cityState: string,
  contentToClearInput: string,
  selectedClearTags: string[] = [],
): PublicScrapeFinding[] {
  const cleanLoc = cityState.trim() || "your region";
  const combinedClear = `${contentToClearInput} ${selectedClearTags.join(" ")}`.toLowerCase();

  const wantsMugshot =
    combinedClear.includes("mugshot") ||
    combinedClear.includes("arrest") ||
    combinedClear.includes("booking") ||
    combinedClear.length === 0;
  const wantsNews =
    combinedClear.includes("news") ||
    combinedClear.includes("blotter") ||
    combinedClear.includes("article");

  return [
    {
      id: "scrape-finding-1",
      sourceType: "mugshot_site",
      sourceTitle: "[DEMO EXAMPLE ONLY — NO PUBLIC SEARCH RUN] Booking & Arrest Aggregator Pattern",
      snippet: wantsMugshot
        ? `Sample scenario (${cleanLoc}): third-party booking aggregators frequently display initial arrest snapshots without updated disposition or completion context. Enable consented discovery to run a real check.`
        : `Sample scenario (${cleanLoc}): archived booking aggregators often omit post-disposition context until formally reviewed.`,
      flaggedForTakedown: false,
      statusFlag: "SYNTHETIC_DEMO_PREVIEW",
      isSyntheticDemo: true,
    },
    {
      id: "scrape-finding-2",
      sourceType: "court_docket",
      sourceTitle: `[DEMO EXAMPLE ONLY — NO PUBLIC SEARCH RUN] Third-Party Docket Mirror Pattern (${cleanLoc})`,
      snippet:
        "Sample scenario: mirror sites often lag behind official court dispositions, expungement orders, or verified reentry proof. No live public search was executed here.",
      flaggedForTakedown: false,
      statusFlag: "SYNTHETIC_DEMO_PREVIEW",
      isSyntheticDemo: true,
    },
    {
      id: "scrape-finding-3",
      sourceType: wantsNews ? "news_blotter" : "data_broker",
      sourceTitle: wantsNews
        ? `[DEMO EXAMPLE ONLY — NO PUBLIC SEARCH RUN] Local Press Archive Pattern (${cleanLoc})`
        : "[DEMO EXAMPLE ONLY — NO PUBLIC SEARCH RUN] Commercial People-Search Broker Pattern",
      snippet: wantsNews
        ? "Sample scenario: dated local blotter items remain indexed without follow-up context. Explicit consent is required before running any live public-web check."
        : "Sample scenario: commercial data brokers often bundle stale address history or unverified flags. This preview uses synthetic examples only.",
      flaggedForTakedown: false,
      statusFlag: "SYNTHETIC_DEMO_PREVIEW",
      isSyntheticDemo: true,
    },
  ];
}

export function computeColumnThreeDiscrepancies(params: {
  subjectName: string;
  contentToClearInput: string;
  selectedClearTags: string[];
  officialRecordInput: string;
  scrapeFindings: PublicScrapeFinding[];
  goals: [string, string, string];
}): LivingInterviewDiscrepancy[] {
  const name = params.subjectName.trim() || "You";
  const clearTarget =
    params.contentToClearInput.trim() ||
    params.selectedClearTags[0] ||
    "Outdated booking & uncontextualized public record hits";
  const recordNote =
    params.officialRecordInput.trim() ||
    "Adjudicated record with active compliance, completed programming, and verified stability.";

  return [
    {
      id: "disc-disposition-gap",
      title: "1. Public Scrape vs. Actual Disposition Discrepancy",
      severity: "actionable_challenge",
      whatYouToldSparky: `Requested clearing / correcting: "${clearTarget}"`,
      whatNetScrapeShows:
        params.scrapeFindings[0]?.snippet ??
        "Third-party scraper shows raw arrest/booking label with no resolution.",
      whatOfficialRecordShows: recordNote,
      recommendedAction:
        "Attach Disposition Correction & FCRA Accuracy Notice to your Context Packet and queue scraper takedown.",
    },
    {
      id: "disc-missing-proof",
      title: "2. Missing Positive Proof & Rehabilitation Gap",
      severity: "missing_positive_proof",
      whatYouToldSparky: `${name} is actively working toward: ${params.goals.filter(Boolean).join(" · ") || "Stable employment, compliance, and forward momentum"}.`,
      whatNetScrapeShows:
        "0% of your verified recovery, work readiness, or post-record stability appears in online search results.",
      whatOfficialRecordShows:
        "Verified forward progress, accountability, and structured 90-day reentry plan on file.",
      recommendedAction:
        "Use your Sparky Narrative Letter + Context Sheet ahead of the background check so decision-makers see the full picture first.",
    },
    {
      id: "disc-privacy-shield",
      title: "3. Privacy Membrane & 7-Year Reporting Boundary",
      severity: "clean_slate_shield",
      whatYouToldSparky:
        "Keep private treatment/supervision details protected inside Column 1 (My Story Membrane).",
      whatNetScrapeShows:
        params.scrapeFindings[2]?.snippet ??
        "Data broker bundles stale personal metadata alongside historical record pointers.",
      whatOfficialRecordShows:
        "Only verified, legally reportable convictions belong in a standard employment background screen.",
      recommendedAction:
        "Keep private medical/treatment notes in your sealed column while sharing only employer-safe proof.",
    },
  ];
}

export function buildMembraneFactsFromInterview(params: {
  contentToClearInput: string;
  selectedClearTags: string[];
  goals: [string, string, string];
  frictions: [string, string, string];
  topSkillProof: string;
}): MembraneFact[] {
  const facts: MembraneFact[] = [];
  const clearText =
    params.contentToClearInput.trim() ||
    params.selectedClearTags.join(", ") ||
    "Keep raw booking/medical details private; clear outdated online scrape hits";

  facts.push({
    id: "mem-clear-1",
    text: `Privacy / Clear Directive: ${clearText}`,
    disposition: "private",
  });

  if (params.topSkillProof.trim()) {
    facts.push({
      id: "mem-proof-1",
      text: `Verified Strength & Work Proof: ${params.topSkillProof.trim()}`,
      disposition: "use",
    });
  }

  params.goals.forEach((goal, idx) => {
    if (goal.trim()) {
      facts.push({
        id: `mem-goal-${idx + 1}`,
        text: `90-Day Goal #${idx + 1}: ${goal.trim()}`,
        disposition: "use",
      });
    }
  });

  params.frictions.forEach((friction, idx) => {
    if (friction.trim()) {
      facts.push({
        id: `mem-friction-${idx + 1}`,
        text: `Friction Point #${idx + 1} (Managed): ${friction.trim()}`,
        disposition: "private",
      });
    }
  });

  return facts;
}

export function buildLivingNarrativeLetter(
  state: {
    subjectName: string;
    cityState: string;
    letterAudience: string;
    missionStatement?: string;
    goals: [string, string, string];
    frictions: [string, string, string];
    topSkillProof: string;
    discrepancies: LivingInterviewDiscrepancy[];
  },
  approvedEvidenceLines: string[] = [],
): string {
  const name = state.subjectName.trim() || "Candidate";
  const location = state.cityState.trim() ? ` (${state.cityState.trim()})` : "";
  const audience = state.letterAudience || "Hiring Manager";
  const mission = state.missionStatement?.trim() || "";
  const goalsList = state.goals.filter((g) => g.trim().length > 0);
  const proof =
    state.topSkillProof.trim() ||
    "dependable work ethic, clear communication, and consistent daily follow-through";

  const discrepancyLine =
    state.discrepancies.length > 0
      ? "Because automated online scrapes and raw background indexes often omit final context and post-record progress, I am sharing this verified summary upfront."
      : "I believe in being direct and accountable upfront so there are no surprises during a background review.";

  const lines: string[] = [
    `Dear ${audience},`,
    "",
    `My name is ${name}${location}, and I am writing to share my current context and work readiness directly. ${discrepancyLine}`,
  ];

  if (mission) {
    lines.push(
      "",
      `My mission is clear: ${mission} Everything on my plan right now exists to back that direction with consistent action.`,
    );
  }

  lines.push(
    "",
    `I have a past record that I take full ownership of without excuses. Since that time, I have focused on building verifiable stability, structured routines, and practical skills. Today, the strongest proof I bring to your team is ${proof}.`,
    "",
    goalsList.length > 0
      ? `Over the next 90 days, my concrete mission milestones are:\n${goalsList.map((g, i) => `  ${i + 1}. ${g}`).join("\n")}`
      : "Over the next 90 days, my focus is consistent performance, reliability, and earning long-term trust through measurable output.",
  );

  if (approvedEvidenceLines.length > 0) {
    lines.push(
      "",
      "Documented Mission Evidence (User-Maintained Proof Log):",
      ...approvedEvidenceLines.map((line) => `  - ${line}`),
    );
  }

  lines.push(
    "",
    "I welcome any questions you may have and appreciate a fair, merit-based look at the work I can do today.",
    "",
    "Respectfully,",
    name,
  );

  return lines.join("\n");
}

export function rebuildResumeFromOldOrGappedInput(params: {
  rawResumeText: string;
  subjectName: string;
  cityState: string;
  topSkillProof: string;
  goals: [string, string, string];
}): string {
  const name = params.subjectName.trim() || "Candidate";
  const loc = params.cityState.trim() || "Local / Open to Shift Work";
  const proof =
    params.topSkillProof.trim() ||
    "Operations support, reliable attendance, safety compliance, and team problem-solving";
  const cleanedRaw = params.rawResumeText.trim();
  const goalOne = params.goals[0]?.trim() || "Full-time fair-chance employment with long-term growth";

  return [
    `${name.toUpperCase()}`,
    `${loc} · Fair-Chance Verified Candidate`,
    "================================================================",
    "",
    "SUMMARY & CURRENT READINESS",
    `Accountable, results-focused worker targeting: ${goalOne}.`,
    `Core strength: ${proof}.`,
    "",
    "KEY SKILLS & VERIFIED PROOF",
    `- ${proof}`,
    "- Consistent schedule management, punctuality, and clear supervisor communication",
    "- Safety-first execution and rapid onboarding in fast-paced environments",
    "",
    "EXPERIENCE & REBUILT WORK HISTORY (GAPS FRAMED HONESTLY)",
    cleanedRaw
      ? cleanedRaw
      : "- Prior hands-on trade, service, and operational experience (rebuilt from starter profile — add specific employers/dates anytime).",
    "",
    "FORWARD COMMITMENT (NEXT 90 DAYS)",
    ...params.goals
      .filter((g) => g.trim())
      .map((g, idx) => `${idx + 1}. ${g.trim()}`),
  ].join("\n");
}

export function formatContextSheetDownloadText(
  state: LivingInterviewContextState,
  approvedEvidenceLines: string[] = [],
): string {
  const lines: string[] = [
    "======================================================================",
    "FELON'S MELON — SPARKY LIVING CONTEXT SHEET & 3-COLUMN RECORD PACKET",
    "======================================================================",
    `Generated: ${new Date(state.updatedAtIso).toLocaleString()}`,
    `Name / Working Identity: ${state.subjectName || "Member"} (${state.cityState || "US"})`,
    `Pseudonymous Rowdy Melon Handle: ${state.rowdyMelonHandle}`,
    `Delivery Email: ${state.deliveryEmail || "Local device download"}`,
    "",
    "----------------------------------------------------------------------",
    "0. YOUR MISSION (NORTH STAR)",
    "----------------------------------------------------------------------",
    `  Mission: ${state.missionStatement?.trim() || "(Not set yet)"}`,
    "",
    "----------------------------------------------------------------------",
    "1. YOUR 3 GOALS (NEXT 90 DAYS)",
    "----------------------------------------------------------------------",
    `  Goal 1: ${state.goals[0] || "(Not set yet)"}`,
    `  Goal 2: ${state.goals[1] || "(Not set yet)"}`,
    `  Goal 3: ${state.goals[2] || "(Not set yet)"}`,
    "",
    "----------------------------------------------------------------------",
    "2. YOUR 3 FRICTION POINTS / OBSTACLES TO CLEAR",
    "----------------------------------------------------------------------",
    `  Obstacle 1: ${state.frictions[0] || "(Not set yet)"}`,
    `  Obstacle 2: ${state.frictions[1] || "(Not set yet)"}`,
    `  Obstacle 3: ${state.frictions[2] || "(Not set yet)"}`,
    "",
    "----------------------------------------------------------------------",
    "3. THREE-COLUMN MEMBRANE SUMMARY",
    "----------------------------------------------------------------------",
    "[COLUMN 1 — WHAT YOU TOLD SPARKY & WHAT YOU WANT CLEARED / KEPT PRIVATE]",
    `  Clear / Privacy Request: ${state.contentToClearInput || state.selectedClearTags.join(", ") || "Standard privacy membrane active"}`,
    ...state.membraneFacts.map(
      (f) => `  - [${f.disposition === "use" ? "SHARE IN STORY" : "KEEP PRIVATE"}] ${f.text}`,
    ),
    "",
    "[COLUMN 2 — WHAT'S OUT THERE (DEMO EXAMPLE ONLY — NO PUBLIC SEARCH RUN)]",
    ...state.scrapeFindings.map(
      (s) =>
        `  - [${s.statusFlag || "SYNTHETIC_DEMO_PREVIEW"}] ${s.sourceTitle}: ${s.snippet}`,
    ),
    "",
    "[COLUMN 3 — DIFFERENCES & DISCREPANCIES (RECORD COMPARISON)]",
    ...state.discrepancies.map(
      (d) =>
        `  * ${d.title}\n    - What Net Scrape Shows: ${d.whatNetScrapeShows}\n    - Actual / Verified Context: ${d.whatOfficialRecordShows}\n    - Next Move: ${d.recommendedAction}`,
    ),
    "",
    "----------------------------------------------------------------------",
    "4. YOUR NARRATIVE LETTER DRAFT",
    "----------------------------------------------------------------------",
    approvedEvidenceLines.length > 0
      ? buildLivingNarrativeLetter(state, approvedEvidenceLines)
      : state.generatedLetter,
    "",
    "----------------------------------------------------------------------",
    "5. BILLING & RENEWAL REMINDER PROMISE (NO CARD ON FILE TODAY)",
    "----------------------------------------------------------------------",
    `  Plan: ${state.billingPromise.planName}`,
    `  Charged Today: $${state.billingPromise.todayChargeUsd.toFixed(2)} (First ${state.billingPromise.trialDays} Days Free)`,
    `  Credit Card Gathered Today: NO (${state.billingPromise.cardGatheredWhen})`,
    `  Billing Reminder Email Date: ${new Date(state.billingPromise.reminderDateIso).toLocaleDateString()}`,
    `  Renewal Decision Date: ${new Date(state.billingPromise.renewalDateIso).toLocaleDateString()} ($${state.billingPromise.baseMonthlyUsd}/mo base or $${state.billingPromise.earnedDiscountMonthlyUsd}/mo with 1 module/mo or BYOK)`,
  ];

  if (state.resume) {
    lines.push(
      "",
      "----------------------------------------------------------------------",
      "6. UPLOADED / REBUILT RESUME SNAPSHOT",
      "----------------------------------------------------------------------",
      `  Source File: ${state.resume.fileName}`,
      state.resume.rebuiltPreview,
    );
  }

  return lines.join("\n");
}

export function createInitialLivingInterviewState(): LivingInterviewContextState {
  const now = new Date();
  const defaultGoals: [string, string, string] = ["", "", ""];
  const defaultFrictions: [string, string, string] = ["", "", ""];
  const initialFindings = runNetScrapeForContext("Member", "Utah", "", []);
  const initialDiscrepancies = computeColumnThreeDiscrepancies({
    subjectName: "Member",
    contentToClearInput: "",
    selectedClearTags: [],
    officialRecordInput: "",
    scrapeFindings: initialFindings,
    goals: defaultGoals,
  });

  const base: LivingInterviewContextState = {
    version: 1,
    updatedAtIso: now.toISOString(),
    completed: false,
    subjectName: "",
    cityState: "",
    rowdyMelonHandle: generateRowdyMelonName({
      goals: ["reentry", "momentum", "focus"],
      frictions: ["background check"],
    }).melonName,
    missionStatement: "",
    contentToClearInput: "",
    selectedClearTags: [],
    membraneFacts: [],
    scrapeCompleted: false,
    scrapeMode: "synthetic_demo_preview",
    scrapeFindings: initialFindings,
    officialRecordInput: "",
    openCaseFlushed: false,
    openCaseNotice: null,
    discrepancies: initialDiscrepancies,
    goals: defaultGoals,
    frictions: defaultFrictions,
    letterAudience: "Employer / Hiring Manager",
    topSkillProof: "",
    deliveryEmail: "",
    sendCopyByEmail: true,
    downloadCopyToDevice: true,
    accountSignedUp: false,
    billingPromise: buildBillingPromise("", now, true),
    generatedLetter: "",
    resume: null,
  };

  base.generatedLetter = buildLivingNarrativeLetter(base);
  return base;
}

export function recomputeLivingInterviewState(
  draft: LivingInterviewContextState,
  nowDate: Date = new Date(),
): LivingInterviewContextState {
  const openCaseCheck = detectImmediateAttorneyUrgency(
    `${draft.missionStatement ?? ""}\n${draft.contentToClearInput}\n${draft.officialRecordInput}`,
  );
  const safeMissionStatement = openCaseCheck.requiresImmediateAttorney
    ? ""
    : (draft.missionStatement ?? "");
  const safeOfficialRecord = openCaseCheck.requiresImmediateAttorney
    ? openCaseCheck.dashboardPlaceholder?.label ??
      "Pending Legal Review Placeholder (Zero Case Facts Stored)"
    : draft.officialRecordInput;

  const handleSeed = draft.goals.some((g) => g.trim().length > 0)
    ? draft.goals
    : safeMissionStatement.trim()
      ? [safeMissionStatement.trim()]
      : [draft.subjectName || "reentry", draft.cityState || "builder", "melon"];
  const rowdyMelonHandle = generateRowdyMelonName({
    goals: handleSeed,
    frictions: draft.frictions,
  }).melonName;

  const scrapeFindings =
    draft.scrapeFindings.length > 0
      ? draft.scrapeFindings
      : runNetScrapeForContext(
          draft.subjectName,
          draft.cityState,
          draft.contentToClearInput,
          draft.selectedClearTags,
        );

  const discrepancies = computeColumnThreeDiscrepancies({
    subjectName: draft.subjectName,
    contentToClearInput: draft.contentToClearInput,
    selectedClearTags: draft.selectedClearTags,
    officialRecordInput: safeOfficialRecord,
    scrapeFindings,
    goals: draft.goals,
  });

  const membraneFacts = buildMembraneFactsFromInterview({
    contentToClearInput: draft.contentToClearInput,
    selectedClearTags: draft.selectedClearTags,
    goals: draft.goals,
    frictions: draft.frictions,
    topSkillProof: draft.topSkillProof,
  });

  const billingPromise = buildBillingPromise(
    draft.deliveryEmail,
    new Date(draft.billingPromise?.startedAtIso || nowDate.toISOString()),
    draft.billingPromise?.reminderAgreed ?? true,
  );

  const nextState: LivingInterviewContextState = {
    ...draft,
    missionStatement: safeMissionStatement,
    updatedAtIso: nowDate.toISOString(),
    rowdyMelonHandle,
    membraneFacts,
    scrapeFindings,
    officialRecordInput: safeOfficialRecord,
    openCaseFlushed: openCaseCheck.requiresImmediateAttorney,
    openCaseNotice: openCaseCheck.requiresImmediateAttorney
      ? openCaseCheck.attorneyDirective
      : null,
    discrepancies,
    billingPromise,
    generatedLetter: "",
  };

  nextState.generatedLetter = buildLivingNarrativeLetter(nextState);
  return nextState;
}

export function saveLivingInterviewContext(state: LivingInterviewContextState): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(LIVING_INTERVIEW_STORAGE_KEY, JSON.stringify(state));
    // Also mirror into Gate A draft key so legacy consumers stay in sync
    const legacyDraft = {
      q1_name: state.subjectName,
      q2_situation: state.contentToClearInput || state.selectedClearTags.join(", "),
      q3_ImmediateNeed: state.goals[0] || "Employment",
      q4_mainGoal: state.goals.filter(Boolean).join("; "),
      q5_topObstacle: state.frictions.filter(Boolean).join("; "),
      q10_workHistory: state.topSkillProof,
      q14_anythingElse: state.officialRecordInput,
    };
    window.localStorage.setItem("fm-gate-a-draft-v1", JSON.stringify(legacyDraft));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadLivingInterviewContext(): LivingInterviewContextState | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(LIVING_INTERVIEW_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as Partial<LivingInterviewContextState>;
    if (!parsed || typeof parsed !== "object") {
      return null;
    }
    const initial = createInitialLivingInterviewState();
    return recomputeLivingInterviewState({
      ...initial,
      ...parsed,
      goals: Array.isArray(parsed.goals) && parsed.goals.length === 3
        ? (parsed.goals as [string, string, string])
        : initial.goals,
      frictions: Array.isArray(parsed.frictions) && parsed.frictions.length === 3
        ? (parsed.frictions as [string, string, string])
        : initial.frictions,
    });
  } catch {
    return null;
  }
}
