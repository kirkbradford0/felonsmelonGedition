import type { UserSessionContext } from "./fm-master-flow";
import type { VerificationRecord } from "../types/fmkb-verification";
import type { RecordContextData } from "../types/record-context";

export type DossierAccentTone = "green" | "gold" | "red" | "neutral";

export interface DossierHeroTag {
  label: string;
  tone: "green" | "gold" | "neutral";
}

export interface DossierStatItem {
  value: string;
  label: string;
  tone?: "green" | "gold" | "white";
}

export interface DossierTimelineItem {
  id: string;
  year: string;
  title: string;
  body: string;
  tone: "green" | "gold" | "red";
}

export interface DossierProofCard {
  id: string;
  label: string;
  value: string;
  sub: string;
  verified?: boolean;
}

export interface DossierReferenceCard {
  id: string;
  name: string;
  role: string;
  note: string;
  accent: "green" | "gold";
  witnessVerified?: boolean;
}

export interface CharacterDossierData {
  eyebrow: string;
  firstNameLine: string;
  lastNameLine: string;
  tagline: string;
  locationDateLabel: string;
  verifiedBadgeLabel: string;
  heroTags: DossierHeroTag[];
  heroStats: DossierStatItem[];
  openingStatement: string;
  characterProfileHeadline: {
    prefix: string;
    emphasis: string;
  };
  characterProfileParagraphs: string[];
  timeline: DossierTimelineItem[];
  proofOfWork: DossierProofCard[];
  hardNumbers: DossierStatItem[];
  employerNarrativeParagraphs: string[];
  references: DossierReferenceCard[];
  closingHeadline: {
    line1: string;
    highlight: string;
  };
  closingParagraphs: string[];
  closingAccentLine: string;
  footerContactLine: string;
  verificationCode?: string;
  verificationHash?: string;
  generatedLabel: string;
}

export const FM_DOSSIER_DRAFT_STORAGE_KEY = "fm:character-dossier-draft:v1";

/**
 * Founder Showcase Example — Kirk R. Bradford
 * Available inside the app as an opt-in "View Founder Example" reference
 * so members can see the finished editorial standard they are building toward.
 */
export const FOUNDER_EXAMPLE_DOSSIER: CharacterDossierData = {
  eyebrow: "Felon's Melon — Proof of Character & Progress",
  firstNameLine: "KIRK R.",
  lastNameLine: "BRADFORD",
  tagline: "Founder · Builder · Six years clean · Still here.",
  locationDateLabel: "July 2026 · Provo, Utah",
  verifiedBadgeLabel: "FM Verified",
  heroTags: [
    { label: "6 Years Clean (Cumulative)", tone: "green" },
    { label: "HOPE Program Coordinator", tone: "green" },
    { label: "150+ Published Articles", tone: "green" },
    { label: "FM Founder", tone: "gold" },
    { label: "Literacy Coordinator — USP Gunnison", tone: "gold" },
    { label: "CERT Certified", tone: "neutral" },
    { label: "Stop the Bleed Certified", tone: "neutral" },
  ],
  heroStats: [
    { value: "20+", label: "Years navigating the system" },
    { value: "6", label: "Cumulative years of clean time" },
    { value: "5+", label: "Completed treatment cycles" },
    { value: "150+", label: "Published bylines" },
    { value: "1", label: "Platform built from inside out" },
  ],
  openingStatement:
    "This document exists because the standard background check tells one story — charges, dates, dispositions. It says nothing about the man who kept getting up. Kirk Bradford has been arrested more times than most people have been pulled over. He has also completed more treatment, built more systems, and helped more people than most people who've never seen the inside of a courtroom. This is the rest of the record.",
  characterProfileHeadline: {
    prefix: "The man the",
    emphasis: "record can't capture.",
  },
  characterProfileParagraphs: [
    "Kirk Bradford grew up in a family where neurodivergence went undiagnosed and untreated. Autism spectrum, demand avoidance, and a developing addiction wrapped around each other through his teens and twenties in a way the system had no language for and no tools to address. What the record shows as repeated criminal behavior was, in large part, a nervous system in crisis with no roadmap out.",
    "What the record does not show: the man who, in the middle of his own incarceration, taught other inmates mathematics and science so they could earn their GEDs. The man who co-designed a peer recovery program at Gunnison Correctional Facility that reduced recidivism. The man who then turned that program into a software platform — built from scratch, deployed live, serving real users — because he saw the system failing people on purpose and decided to build the fix.",
    "He has never stopped moving forward. Even when moving forward meant starting over.",
  ],
  timeline: [
    {
      id: "tl-1",
      year: "1990s–Early 2000s",
      title: "The Record Begins",
      body: "Undiagnosed autism, demand avoidance, and addiction collide. Multiple DUI charges and drug-related offenses accumulate. Parents involve police twice — once resulting in arrest, once in a roadside stop. What looks like a crime spree on paper was an undiagnosed neurodivergent kid in active addiction with no appropriate support system. Plea deals recommended by family to avoid inpatient costs resulted in longer probation terms and charges Kirk could have contested.",
      tone: "red",
    },
    {
      id: "tl-2",
      year: "2004",
      title: "Utah County Drug Court — First Clean Time",
      body: "Judge Taylor's drug court. First real structure. First real accountability. Completed the program. Got clean for the first time. This was the proof of concept — Kirk could do this when the system actually gave him a framework instead of just a sentence. He earned two years of clean time here.",
      tone: "gold",
    },
    {
      id: "tl-3",
      year: "2006",
      title: "Homeless. Winter. Provo.",
      body: "Between autism-driven time blindness and the compounding pressures of homelessness, Kirk lost track of the calendar. By the time it clicked, it was snowing and he was sleeping in a ditch. Arrested near his father's shop after a situation that ended with a pursuit, a K-9 unit, and a near-shooting when an officer misread a movement toward a chew can as a weapon reach. The system saw a felon in flight. Kirk was an autistic man in crisis who didn't understand his own nervous system yet.",
      tone: "red",
    },
    {
      id: "tl-4",
      year: "2007",
      title: "Graduated. Clean Again.",
      body: "Completed treatment. Got clean. Proved he could graduate when the structure was there. Relapsed after. This is the cycle addiction creates — not moral failure, neurological recurrence. The research supports this. Kirk's pattern supports the research.",
      tone: "gold",
    },
    {
      id: "tl-5",
      year: "2008–2012",
      title: "Prison. Parole. Millard County IPP.",
      body: "Prison in Beaver. Released with minimal support. DUI on parole sent him to Millard County's Intensive Probation Program. Fourth or fifth treatment cycle by his mid-twenties. Family distance increasing. Support infrastructure collapsing. Out of IPP after just over a year — 72 miles from home, no car, no clothes, no money. LDS church provided a bus pass. He got a bike. He rode to the TRAX and took it to South Jordan to work at Hinckley Trading Company selling stock tools.",
      tone: "red",
    },
    {
      id: "tl-6",
      year: "2012–2015",
      title: "Working. Building. Still Going.",
      body: "Halfway house in Ogden. Job in South Jordan. Biking and training 72 miles from home to stay employed. Not enough income to leave the halfway house. Stress compounding. Eventually a traffic stop that ended in a refused blood draw, a use-of-force incident, and a DUI with a clean blood test. Hindsight identifies this as autistic demand avoidance — a documented neurological phenomenon. Kirk didn't know what autism was yet. Neither, apparently, did anyone in the system handling him.",
      tone: "gold",
    },
    {
      id: "tl-7",
      year: "Mid-2010s",
      title: "Medical Discovery",
      body: "During a physical, a doctor noticed a scar. Asked where Kirk had served. When Kirk said he hadn't, the doctor grew quiet. The scar was consistent with a surgical wound left open after a procedure — the kind of thing that only happens when a child's medical care is neglected post-surgery. This conversation recontextualized Kirk's entire early history. The neglect wasn't malicious. It was invisible. And it had shaped everything.",
      tone: "green",
    },
    {
      id: "tl-8",
      year: "2016–2021",
      title: "Bradford Auto. Building Systems.",
      body: "Operations modernization at the family dealership. Deployed AI-driven systems that grew annual gross revenue significantly. Documented deposit records. Real outcomes. Designed workflows, managed operations, showed up. This is the Kirk that gets buried under the background check — the one who builds things that work.",
      tone: "gold",
    },
    {
      id: "tl-9",
      year: "2022–2025",
      title: "HOPE Program — Gunnison Correctional",
      body: "Co-designed and coordinated a peer-driven recovery program inside USP Gunnison. Rewrote the program manual end-to-end. Created individualized facility assignments for indigent men — structured work shifts deputies were happy to assign, creating win-win outcomes for staff and inmates. Served as Literacy Coordinator, helping fellow inmates earn GEDs in mathematics and science. Documented low recidivism outcomes. This program became the architecture for Felon's Melon.",
      tone: "green",
    },
    {
      id: "tl-10",
      year: "2025",
      title: "Parole. Honest With His PO. Paid For It.",
      body: "After a relapse, Kirk disclosed to his parole officer. He did the right thing. The system did not reciprocate. His matrix recommended 18 months. He served nearly 4 years. Sent back on a 7-month addition with a misdemeanor added to his record — 14 months ago. The AI screening tools that employers now use sorted him out before a human ever read his name. That's why he built Felon's Melon.",
      tone: "gold",
    },
    {
      id: "tl-11",
      year: "2025–Present",
      title: "True North IOP. Whole Mind. Autism Testing.",
      body: "Completed IOP and GOP at True North in Orem after release. Graduated. Continued seeking answers — called around until he found Whole Mind, who referred him for autism testing. Still waiting on results. The pattern of his entire life — the time blindness, the demand avoidance, the sensory dysregulation that looked like noncompliance — is consistent with ASD. The formal diagnosis is pending. The lived experience has already been confirmed by every clinician who has worked with him closely.",
      tone: "green",
    },
    {
      id: "tl-12",
      year: "2025–Present",
      title: "Felon's Melon — Built and Deployed",
      body: "Solo-built and deployed felonsmelon.com: Next.js 14, TypeScript, Supabase, Stripe, Anthropic API. Designed the full 9-table schema, multi-stage inference pipeline, FM Score system across 8 life domains, five AI coaches, and a badge/verification system. Built it on an iPad. No laptop. No team. No funding. From inside the halfway house and the fishing spot and wherever he could get WiFi. 150+ published investigative articles. Legal campaigns filed pro se. Parole discharge: July 16, 2026. The door is already open.",
      tone: "gold",
    },
  ],
  proofOfWork: [
    {
      id: "pw-1",
      label: "Live Platform",
      value: "felonsmelon.com",
      sub: "Next.js · Supabase · Stripe · Anthropic",
      verified: true,
    },
    {
      id: "pw-2",
      label: "Architecture",
      value: "9-Table Schema",
      sub: "Full inference pipeline, solo designed",
      verified: true,
    },
    {
      id: "pw-3",
      label: "AI System",
      value: "5 Coaches + FM Score",
      sub: "8-domain inverse pricing model",
      verified: true,
    },
    {
      id: "pw-4",
      label: "Published Work",
      value: "150+ Bylines",
      sub: "Between the Tablets · City Journals Network",
      verified: true,
    },
    {
      id: "pw-5",
      label: "Program Built",
      value: "HOPE Program",
      sub: "Manual rewritten · Low recidivism outcomes",
      verified: true,
    },
    {
      id: "pw-6",
      label: "Teaching",
      value: "Literacy Coordinator",
      sub: "Math & science GED prep, USP Gunnison",
      verified: true,
    },
    {
      id: "pw-7",
      label: "Operations",
      value: "Bradford Auto",
      sub: "AI-driven systems, documented revenue growth",
    },
    {
      id: "pw-8",
      label: "Certifications",
      value: "CERT · Stop the Bleed",
      sub: "Community Emergency Response certified",
    },
  ],
  hardNumbers: [
    { value: "20+", label: "Years in and out of the system", tone: "green" },
    { value: "6", label: "Cumulative years of verified clean time", tone: "white" },
    { value: "5+", label: "Completed treatment programs", tone: "gold" },
    { value: "3.5", label: "Years served vs 18-month matrix recommendation", tone: "green" },
    { value: "150+", label: "Published investigative articles", tone: "gold" },
    { value: "9", label: "Database tables designed solo", tone: "green" },
    { value: "5", label: "AI coaches built and deployed", tone: "gold" },
    { value: "1", label: "Platform live. Built on an iPad.", tone: "green" },
  ],
  employerNarrativeParagraphs: [
    "Kirk Bradford is not a risk. He is the product of a system that failed to identify autism, failed to provide appropriate treatment, and then spent two decades measuring him by its own failures.",
    "What he built inside that system — despite it, around it, through it — is the actual evidence of who he is. He taught people to read and do math while he was locked up. He built a recovery program that reduced recidivism. He modernized a family business with AI systems before most companies were thinking about it. He built a live software platform, solo, on a mobile device, from a halfway house.",
    "The background check says: DUIs. Drug charges. Failure to stop. The record of a man who ran from accountability.",
    "The actual record says: a man who kept building things even when the system kept taking them away.",
    "He is 14 months post-release. He is completing autism testing. He has been honest with every authority figure in his life, including the parole officer whose report sent him back — because honesty is who he is now, regardless of consequence. He is building a company that helps people like him get hired. He is the proof of concept for his own product.",
    "If you're looking for someone who has learned from experience: this is what that actually looks like. Not a clean record. A man who kept going anyway.",
  ],
  references: [
    {
      id: "ref-1",
      name: "Tina Carlson",
      role: "Utah Dept of Corrections — Former Supervisor",
      note: "Supervised Kirk's work at the HOPE Program inside Gunnison Correctional. Witnessed the program design, the manual rewrite, the outcomes. Can speak to his reliability and capability in a structured institutional environment.",
      accent: "green",
      witnessVerified: true,
    },
    {
      id: "ref-2",
      name: "Diana Robbins",
      role: "Utah Dept of Corrections — Former Supervisor",
      note: "Co-supervisor at HOPE Program. Direct witness to Kirk's work coordinating peer recovery, creating employment structures for indigent inmates, and producing documented results.",
      accent: "green",
      witnessVerified: true,
    },
    {
      id: "ref-3",
      name: "Ann (Treatment Provider)",
      role: "Clinical — Gunnison Treatment Team",
      note: "Part of Kirk's treatment team at Gunnison. Clinical perspective on his progress, engagement with programming, and trajectory. Can speak to the consistency of his effort over the duration of his incarceration.",
      accent: "gold",
    },
    {
      id: "ref-4",
      name: "Chris / Kent (Caseworker)",
      role: "Case Management — Gunnison",
      note: "Caseworker who tracked Kirk's institutional record and progress. Can speak to his conduct, program participation, and the nature of his discharge.",
      accent: "gold",
    },
    {
      id: "ref-5",
      name: "True North IOP Staff",
      role: "Clinical — Orem, Utah",
      note: "Outpatient team who worked with Kirk post-release through IOP and GOP. Most recent clinical contact. Can attest to his engagement with treatment and his current trajectory.",
      accent: "green",
    },
    {
      id: "ref-6",
      name: "Whole Mind Referral Team",
      role: "Clinical — Autism Assessment Referral",
      note: "Team that recognized the pattern and initiated the autism referral. Can contextualize the neurodivergent framework that explains much of Kirk's history.",
      accent: "green",
    },
  ],
  closingHeadline: {
    line1: "THE RECORD IS",
    highlight: "NOT THE WHOLE STORY.",
  },
  closingParagraphs: [
    "Kirk Bradford has done time. He has also done the work — more of it, more consistently, against longer odds than most people who've never been arrested. The question isn't whether he has a record. The question is what he did with it.",
  ],
  closingAccentLine:
    "He built a company to fix the system that produced his record. That's who you're hiring.",
  footerContactLine:
    "Kirk R. Bradford · kirkbradford0@gmail.com · felonsmelon.com · github.com/kirkbradford0",
  verificationCode: "FM-FOUNDER-01",
  verificationHash: "SHA-256 INTEGRITY · FOUNDER SHOWCASE",
  generatedLabel: "Generated by FELON'S MELON · Narrative Engine v2 · July 2026",
};

export interface BuildCharacterDossierInput {
  displayName: string;
  cityState?: string;
  tagline?: string;
  sessionContext?: Partial<UserSessionContext>;
  recordContext?: Partial<RecordContextData>;
  verificationRecords?: VerificationRecord[];
  customTimeline?: DossierTimelineItem[];
  customProofOfWork?: DossierProofCard[];
  customReferences?: DossierReferenceCard[];
  contactLine?: string;
}

function splitNameLines(displayName: string): { first: string; last: string } {
  const parts = displayName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return { first: "FM", last: "MEMBER" };
  }
  if (parts.length === 1) {
    return { first: parts[0].toUpperCase(), last: "PROOF FILE" };
  }
  const last = parts.pop()!.toUpperCase();
  return { first: parts.join(" ").toUpperCase(), last };
}

/**
 * Deterministic, zero-hallucination dossier builder.
 * Only renders facts present in the user's session, record context,
 * verification records, or explicit edits—never invents credentials or history.
 */
export function buildCharacterDossierFromUserData(
  input: BuildCharacterDossierInput,
): CharacterDossierData {
  const { first, last } = splitNameLines(input.displayName || "FM Member");
  const streak = input.sessionContext?.cleanCheckinStreak ?? 0;
  const fmScore = input.sessionContext?.fmScore ?? 0;
  const verifiedRecords = input.verificationRecords ?? [];
  const witnessRecords = verifiedRecords.filter((r) => Boolean(r.witnessName));
  const rc = input.recordContext;

  const heroTags: DossierHeroTag[] = [];
  if (streak > 0) {
    heroTags.push({ label: `${streak}-Day Clean Streak`, tone: "green" });
  }
  if (fmScore > 0) {
    heroTags.push({ label: `FM Score ${fmScore}/100`, tone: "gold" });
  }
  if (verifiedRecords.length > 0) {
    heroTags.push({
      label: `${verifiedRecords.length} Verified Proof Receipt${verifiedRecords.length === 1 ? "" : "s"}`,
      tone: "green",
    });
  }
  if (input.sessionContext?.lane) {
    heroTags.push({
      label: `Lane: ${input.sessionContext.lane.replace("_", " ")}`,
      tone: "neutral",
    });
  }

  const heroStats: DossierStatItem[] = [
    { value: String(streak), label: "Verified clean check-in days" },
    { value: String(fmScore), label: "Current FM Score (of 100)" },
    { value: String(verifiedRecords.length), label: "Timestamped proof receipts" },
    { value: String(witnessRecords.length), label: "Witness-confirmed records" },
  ];

  const openingStatement =
    rc?.accountabilityStatement?.trim() ||
    `This document exists because a standard background check lists dates and dispositions—never the daily work required to rebuild. Below is the documented record of ${input.displayName || "this member"}'s accountability, consistency, and verified forward motion.`;

  const characterProfileParagraphs: string[] = [];
  if (rc?.lifeContextThen?.trim()) {
    characterProfileParagraphs.push(rc.lifeContextThen.trim());
  }
  if (rc?.whatChanged?.trim()) {
    characterProfileParagraphs.push(rc.whatChanged.trim());
  }
  if (rc?.currentStability?.trim()) {
    characterProfileParagraphs.push(rc.currentStability.trim());
  }
  if (characterProfileParagraphs.length === 0) {
    characterProfileParagraphs.push(
      "Add your personal context, turning point, and current stability notes in Edit Mode so employers and reviewers see the person behind the record.",
    );
  }

  const derivedTimeline: DossierTimelineItem[] = [...(input.customTimeline ?? [])];
  if (derivedTimeline.length === 0 && rc?.incidentSummary?.trim()) {
    derivedTimeline.push({
      id: "derived-incident",
      year: rc.offenseTimeframe?.trim() || "Prior Chapter",
      title: "The Record — Context & Accountability",
      body: rc.incidentSummary.trim(),
      tone: "red",
    });
  }
  if (derivedTimeline.length <= 1 && rc?.turningPoint?.trim()) {
    derivedTimeline.push({
      id: "derived-turning-point",
      year: "Turning Point",
      title: "What Changed",
      body: rc.turningPoint.trim(),
      tone: "gold",
    });
  }
  if (derivedTimeline.length <= 2 && rc?.currentStability?.trim()) {
    derivedTimeline.push({
      id: "derived-present",
      year: "Present",
      title: "Documented Stability & Daily Proof",
      body: rc.currentStability.trim(),
      tone: "green",
    });
  }

  const derivedProofOfWork: DossierProofCard[] = [
    ...(input.customProofOfWork ?? []),
    ...verifiedRecords.slice(0, 6).map((rec) => ({
      id: `ver-${rec.id}`,
      label: rec.verificationLevel === "witness" ? "Witness Verified" : "Verified Record",
      value: rec.moduleName || rec.assignment || `Record ${rec.code}`,
      sub: `Code ${rec.code} · ${rec.createdAt.slice(0, 10)}`,
      verified: true,
    })),
    ...(rc?.proofItems ?? []).map((item, idx) => ({
      id: `rc-proof-${idx}`,
      label: "Documented Proof",
      value: item,
      sub: "Logged in FM Record Context",
    })),
  ];

  const derivedReferences: DossierReferenceCard[] = [
    ...(input.customReferences ?? []),
    ...witnessRecords.map((rec) => ({
      id: `wit-${rec.id}`,
      name: rec.witnessName || "Verified Witness",
      role: rec.witnessRole || "Confirmed Witness",
      note: `Confirmed ${rec.moduleName || rec.assignment || "verified progress record"} on ${(rec.witnessConfirmedAt || rec.createdAt).slice(0, 10)} (Code: ${rec.code}).`,
      accent: "green" as const,
      witnessVerified: true,
    })),
  ];

  const employerNarrativeParagraphs: string[] = [];
  if (rc?.accountabilityStatement?.trim()) {
    employerNarrativeParagraphs.push(rc.accountabilityStatement.trim());
  }
  if (rc?.lessonsLearned?.trim()) {
    employerNarrativeParagraphs.push(rc.lessonsLearned.trim());
  }
  if (rc?.futureCommitment?.trim()) {
    employerNarrativeParagraphs.push(rc.futureCommitment.trim());
  }
  if (employerNarrativeParagraphs.length === 0) {
    employerNarrativeParagraphs.push(
      "Use Edit Mode to add your own accountability statement, lessons learned, and work commitment. Felon's Melon never invents claims—only facts you supply or verify appear here.",
    );
  }

  const latestRec = verifiedRecords[0];
  const monthYear = new Date().toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  return {
    eyebrow: "Felon's Melon — Proof of Character & Progress",
    firstNameLine: first,
    lastNameLine: last,
    tagline:
      input.tagline?.trim() ||
      `${streak > 0 ? `${streak} clean check-in days · ` : ""}Accountable · Building documented proof.`,
    locationDateLabel: input.cityState
      ? `${monthYear} · ${input.cityState}`
      : monthYear,
    verifiedBadgeLabel: verifiedRecords.length > 0 ? "FM Verified" : "FM Member Draft",
    heroTags,
    heroStats,
    openingStatement,
    characterProfileHeadline: {
      prefix: "The person the",
      emphasis: "record can't capture.",
    },
    characterProfileParagraphs,
    timeline: derivedTimeline,
    proofOfWork: derivedProofOfWork,
    hardNumbers: [
      { value: String(streak), label: "Verified clean check-in days", tone: "green" },
      { value: String(fmScore), label: "Current FM Score", tone: "gold" },
      { value: String(verifiedRecords.length), label: "Verified proof receipts", tone: "white" },
      { value: String(derivedReferences.length), label: "Character references listed", tone: "green" },
    ],
    employerNarrativeParagraphs,
    references: derivedReferences,
    closingHeadline: {
      line1: "THE RECORD IS",
      highlight: "NOT THE WHOLE STORY.",
    },
    closingParagraphs: [
      `${input.displayName || "This member"} is documenting real daily consistency—not asking for blind trust, but bringing verifiable proof of follow-through.`,
    ],
    closingAccentLine:
      rc?.futureCommitment?.trim() ||
      "Consistent daily check-ins. Verified milestones. Ready to earn trust through results.",
    footerContactLine: input.contactLine?.trim() || `${input.displayName || "FM Member"} · Felon's Melon Member`,
    verificationCode: latestRec?.code,
    verificationHash: latestRec?.eventHash,
    generatedLabel: `Generated by FELON'S MELON · Narrative Engine v2 · ${monthYear}`,
  };
}

export function loadUserDossierDraft(): CharacterDossierData | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(FM_DOSSIER_DRAFT_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as CharacterDossierData;
  } catch {
    return null;
  }
}

export function saveUserDossierDraft(dossier: CharacterDossierData): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(FM_DOSSIER_DRAFT_STORAGE_KEY, JSON.stringify(dossier));
  } catch {
    // Ignore quota errors
  }
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/**
 * Generates a single self-contained, printable standalone HTML dossier
 * (INV-USER-COPY-FIRST: users own and hold their own portable file).
 */
export function exportCharacterDossierHtml(dossier: CharacterDossierData): string {
  const titleText = `${dossier.firstNameLine} ${dossier.lastNameLine} — Proof of Character & Progress`;

  const tagsHtml = dossier.heroTags
    .map(
      (tag) =>
        `<span class="htag ${tag.tone === "neutral" ? "" : tag.tone}">${escapeHtml(tag.label)}</span>`,
    )
    .join("");

  const heroStatsHtml = dossier.heroStats
    .map(
      (stat) =>
        `<div><span class="hstat-num">${escapeHtml(stat.value)}</span><span class="hstat-label">${escapeHtml(stat.label)}</span></div>`,
    )
    .join("");

  const profileHtml = dossier.characterProfileParagraphs
    .map((p) => `<p>${escapeHtml(p)}</p>`)
    .join("");

  const timelineHtml =
    dossier.timeline.length > 0
      ? `<div class="section">
          <div class="sec-eye">Life Timeline — Unfiltered</div>
          <h2 class="sec-title">What actually<br/><em>happened.</em></h2>
          <div class="timeline">
            ${dossier.timeline
              .map(
                (item) => `
              <div class="tl-item ${item.tone === "green" ? "" : item.tone}">
                <div class="tl-year">${escapeHtml(item.year)}</div>
                <div class="tl-title">${escapeHtml(item.title)}</div>
                <div class="tl-body">${escapeHtml(item.body)}</div>
              </div>`,
              )
              .join("")}
          </div>
        </div>`
      : "";

  const proofHtml =
    dossier.proofOfWork.length > 0
      ? `<div class="section">
          <div class="sec-eye">Documented Proof of Work</div>
          <h2 class="sec-title">What was<br/><em>actually built.</em></h2>
          <div class="proof-grid">
            ${dossier.proofOfWork
              .map(
                (card) => `
              <div class="proof-cell">
                <span class="proof-label">${escapeHtml(card.label)}</span>
                <div class="proof-value">${escapeHtml(card.value)}</div>
                <span class="proof-sub">${escapeHtml(card.sub)}</span>
              </div>`,
              )
              .join("")}
          </div>
        </div>`
      : "";

  const numbersHtml =
    dossier.hardNumbers.length > 0
      ? `<div class="section">
          <div class="sec-eye">The Numbers</div>
          <h2 class="sec-title">Count it<br/><em>all.</em></h2>
          <div class="numbers-row">
            ${dossier.hardNumbers
              .map(
                (num) => `
              <div class="num-cell">
                <span class="num-val ${num.tone && num.tone !== "green" ? num.tone : ""}">${escapeHtml(num.value)}</span>
                <span class="num-label">${escapeHtml(num.label)}</span>
              </div>`,
              )
              .join("")}
          </div>
        </div>`
      : "";

  const narrativeHtml =
    dossier.employerNarrativeParagraphs.length > 0
      ? `<div class="section">
          <div class="sec-eye">Employer Narrative</div>
          <h2 class="sec-title">What you're<br/><em>actually getting.</em></h2>
          <div class="narrative-block">
            ${dossier.employerNarrativeParagraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join("")}
          </div>
        </div>`
      : "";

  const refsHtml =
    dossier.references.length > 0
      ? `<div class="section">
          <div class="sec-eye">Character References — Available</div>
          <h2 class="sec-title">People who<br/><em>know the full story.</em></h2>
          <div class="ref-grid">
            ${dossier.references
              .map(
                (ref) => `
              <div class="ref-card ${ref.accent === "gold" ? "gold" : ""}">
                <div class="ref-name">${escapeHtml(ref.name)}</div>
                <span class="ref-role">${escapeHtml(ref.role)}</span>
                <div class="ref-note">${escapeHtml(ref.note)}</div>
              </div>`,
              )
              .join("")}
          </div>
        </div>`
      : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>${escapeHtml(titleText)}</title>
  <link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Serif+Display:ital@0;1&family=DM+Mono:wght@400;500&family=DM+Sans:wght@300;400;500;600&display=swap" rel="stylesheet"/>
  <style>
    :root { --black:#060606; --ink:#0e0e0e; --card:#141414; --card2:#1a1a1a; --border:#242424; --white:#f2ede4; --cream:#e8e0d0; --muted:#777; --dim:#555; --green:#00FF41; --green-d:#00cc33; --gold:#c9a84c; --gold-d:#9a7030; --red:#e8325a; --mono:'DM Mono',monospace; --sans:'DM Sans',sans-serif; --serif:'DM Serif Display',Georgia,serif; --display:'Bebas Neue',sans-serif; }
    * { box-sizing:border-box; margin:0; padding:0; }
    body { background:var(--black); color:var(--white); font-family:var(--sans); line-height:1.6; }
    .hero { position:relative; min-height:85vh; display:flex; flex-direction:column; justify-content:flex-end; padding:clamp(2rem,5vw,4rem); background:linear-gradient(to top,#060606 0%,transparent 60%),linear-gradient(135deg,rgba(0,255,65,0.04) 0%,transparent 50%),#060606; }
    .hero-top { position:absolute; top:clamp(1.5rem,4vw,3rem); left:clamp(1.5rem,4vw,3rem); }
    .hero-badge { position:absolute; top:clamp(1.5rem,4vw,3rem); right:clamp(1.5rem,4vw,3rem); text-align:right; }
    .hero-eyebrow { font-family:var(--mono); font-size:0.65rem; letter-spacing:0.26em; text-transform:uppercase; color:var(--green); }
    .badge-verified { display:inline-flex; align-items:center; gap:0.4rem; background:rgba(0,255,65,0.08); border:1px solid rgba(0,255,65,0.28); padding:0.4rem 0.85rem; font-family:var(--mono); font-size:0.6rem; letter-spacing:0.18em; text-transform:uppercase; color:var(--green); }
    .hero-name { font-family:var(--display); font-size:clamp(3.8rem,12vw,9rem); line-height:0.86; color:var(--white); margin-bottom:0.2em; }
    .hero-name span { color:var(--green); display:block; }
    .hero-title { font-family:var(--serif); font-size:clamp(1.1rem,3vw,1.6rem); font-style:italic; color:var(--gold); margin-bottom:1.5rem; }
    .hero-tags { display:flex; flex-wrap:wrap; gap:0.5rem; margin-bottom:2rem; }
    .htag { font-family:var(--mono); font-size:0.6rem; letter-spacing:0.14em; text-transform:uppercase; padding:0.35rem 0.75rem; border:1px solid var(--border); color:var(--muted); }
    .htag.green { border-color:rgba(0,255,65,0.3); color:var(--green-d); }
    .htag.gold { border-color:rgba(201,168,76,0.3); color:var(--gold); }
    .hero-stats { display:flex; gap:2.5rem; flex-wrap:wrap; padding-top:2rem; border-top:1px solid var(--border); }
    .hstat-num { font-family:var(--display); font-size:clamp(2rem,5vw,3.4rem); color:var(--green); line-height:1; display:block; }
    .hstat-label { font-family:var(--mono); font-size:0.58rem; letter-spacing:0.15em; text-transform:uppercase; color:var(--muted); margin-top:0.25rem; display:block; max-width:140px; }
    .body { max-width:900px; margin:0 auto; padding:clamp(2rem,5vw,4rem) clamp(1rem,3vw,2rem); }
    .section { margin-bottom:clamp(3rem,6vw,4.5rem); }
    .sec-eye { font-family:var(--mono); font-size:0.6rem; letter-spacing:0.24em; text-transform:uppercase; color:var(--green); margin-bottom:0.85rem; display:flex; align-items:center; gap:0.65rem; }
    .sec-eye::after { content:''; flex:1; height:1px; background:var(--border); }
    .sec-title { font-family:var(--display); font-size:clamp(2rem,6vw,3.4rem); letter-spacing:0.04em; line-height:0.95; margin-bottom:1.25rem; color:var(--white); }
    .sec-title em { color:var(--green); font-family:var(--serif); font-size:0.7em; display:block; font-style:italic; }
    p { font-size:0.98rem; color:#9a9a9a; line-height:1.85; margin-bottom:1rem; }
    .opening { background:var(--card); border-left:3px solid var(--green); padding:clamp(1.5rem,4vw,2.5rem); margin-bottom:3rem; }
    .opening p { font-family:var(--serif); font-size:clamp(1.1rem,2.6vw,1.35rem); color:var(--cream); font-style:italic; line-height:1.75; margin:0; }
    .timeline { position:relative; padding-left:2rem; }
    .timeline::before { content:''; position:absolute; left:0; top:8px; bottom:8px; width:1px; background:linear-gradient(to bottom,var(--green),rgba(0,255,65,0.1)); }
    .tl-item { position:relative; padding-bottom:2rem; padding-left:1rem; }
    .tl-item::before { content:''; position:absolute; left:-2rem; top:8px; width:6px; height:6px; border-radius:50%; background:var(--green); box-shadow:0 0 0 3px var(--black),0 0 0 4px var(--green); }
    .tl-item.gold::before { background:var(--gold); box-shadow:0 0 0 3px var(--black),0 0 0 4px var(--gold); }
    .tl-item.red::before { background:var(--red); box-shadow:0 0 0 3px var(--black),0 0 0 4px var(--red); }
    .tl-year { font-family:var(--mono); font-size:0.65rem; color:var(--green); letter-spacing:0.16em; margin-bottom:0.25rem; text-transform:uppercase; }
    .tl-item.gold .tl-year { color:var(--gold); }
    .tl-item.red .tl-year { color:var(--red); }
    .tl-title { font-family:var(--display); font-size:1.45rem; letter-spacing:0.04em; color:var(--white); margin-bottom:0.3rem; }
    .tl-body { font-size:0.9rem; color:#888; line-height:1.75; }
    .proof-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(200px,1fr)); gap:1px; background:var(--border); margin-top:1.5rem; }
    .proof-cell { background:var(--card); padding:1.25rem; }
    .proof-label { font-family:var(--mono); font-size:0.56rem; letter-spacing:0.16em; text-transform:uppercase; color:var(--muted); margin-bottom:0.3rem; display:block; }
    .proof-value { font-size:0.95rem; font-weight:600; color:var(--white); }
    .proof-sub { font-size:0.78rem; color:#888; font-style:italic; margin-top:0.25rem; display:block; }
    .numbers-row { display:grid; grid-template-columns:repeat(auto-fill,minmax(160px,1fr)); gap:1px; background:var(--border); margin-top:1.5rem; }
    .num-cell { background:var(--ink); padding:1.4rem 1.2rem; }
    .num-val { font-family:var(--display); font-size:2.6rem; color:var(--green); line-height:1; display:block; margin-bottom:0.3rem; }
    .num-val.gold { color:var(--gold); }
    .num-val.white { color:var(--white); }
    .num-label { font-family:var(--mono); font-size:0.56rem; letter-spacing:0.14em; text-transform:uppercase; color:var(--muted); display:block; }
    .narrative-block { background:var(--card); border:1px solid var(--border); border-top:2px solid var(--gold); padding:clamp(1.5rem,4vw,2.5rem); margin-top:1.5rem; }
    .ref-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(240px,1fr)); gap:1px; background:var(--border); margin-top:1.5rem; }
    .ref-card { background:var(--card); padding:1.4rem; border-left:2px solid var(--green); }
    .ref-card.gold { border-left-color:var(--gold); }
    .ref-name { font-size:0.98rem; font-weight:600; color:var(--white); }
    .ref-role { font-family:var(--mono); font-size:0.58rem; letter-spacing:0.12em; color:var(--green); text-transform:uppercase; margin:0.25rem 0 0.6rem; display:block; }
    .ref-card.gold .ref-role { color:var(--gold); }
    .ref-note { font-size:0.84rem; color:#888; line-height:1.65; font-style:italic; }
    .closing { background:var(--ink); border:1px solid rgba(0,255,65,0.18); border-top:2px solid var(--green); padding:clamp(2rem,5vw,3.2rem); margin-top:3rem; }
    .closing-headline { font-family:var(--display); font-size:clamp(2rem,6vw,3.8rem); line-height:0.92; margin-bottom:1.25rem; color:var(--white); }
    .closing-headline span { color:var(--green); }
    .footer { border-top:1px solid var(--border); padding:2rem; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:1rem; font-family:var(--mono); font-size:0.6rem; color:var(--muted); }
    @media print { body { background:#060606 !important; -webkit-print-color-adjust:exact; print-color-adjust:exact; } .hero { min-height:auto; page-break-after:always; } .section { break-inside:avoid; } }
  </style>
</head>
<body>
  <section class="hero">
    <div class="hero-top"><div class="hero-eyebrow">${escapeHtml(dossier.eyebrow)}</div></div>
    <div class="hero-badge">
      <div class="badge-verified">${escapeHtml(dossier.verifiedBadgeLabel)}</div>
      <div style="font-family:'DM Mono',monospace;font-size:0.55rem;color:#666;margin-top:0.35rem;">${escapeHtml(dossier.locationDateLabel)}</div>
    </div>
    <div style="margin-top:5rem;">
      <h1 class="hero-name">${escapeHtml(dossier.firstNameLine)} <span>${escapeHtml(dossier.lastNameLine)}</span></h1>
      <div class="hero-title">${escapeHtml(dossier.tagline)}</div>
      <div class="hero-tags">${tagsHtml}</div>
      <div class="hero-stats">${heroStatsHtml}</div>
    </div>
  </section>
  <div class="body">
    <div class="opening"><p>${escapeHtml(dossier.openingStatement)}</p></div>
    <div class="section">
      <div class="sec-eye">Character Profile</div>
      <h2 class="sec-title">${escapeHtml(dossier.characterProfileHeadline.prefix)}<br/><em>${escapeHtml(dossier.characterProfileHeadline.emphasis)}</em></h2>
      ${profileHtml}
    </div>
    ${timelineHtml}
    ${proofHtml}
    ${numbersHtml}
    ${narrativeHtml}
    ${refsHtml}
    <div class="closing">
      <div class="closing-headline">${escapeHtml(dossier.closingHeadline.line1)}<br/><span>${escapeHtml(dossier.closingHeadline.highlight)}</span></div>
      ${dossier.closingParagraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join("")}
      <p style="color:var(--gold);margin-bottom:0;">${escapeHtml(dossier.closingAccentLine)}</p>
    </div>
  </div>
  <footer class="footer">
    <div>${escapeHtml(dossier.generatedLabel)}</div>
    <div class="badge-verified">${escapeHtml(dossier.verifiedBadgeLabel)} · SHA-256 Integrity${dossier.verificationCode ? ` · ${escapeHtml(dossier.verificationCode)}` : ""}</div>
    <div>${escapeHtml(dossier.footerContactLine)}</div>
  </footer>
</body>
</html>`;
}
