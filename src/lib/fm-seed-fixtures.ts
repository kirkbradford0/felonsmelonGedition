import type { FMIntakeCategory, FMIntakeResult, FMProofOpportunity } from "../types/fm-intake";
import type {
  FMProofAudience,
  FMProofCategory,
  FMProofEvidenceItem,
  FMProofStrength,
  FMProofVerificationStatus,
} from "../types/fm-proof-engine";
import type {
  NarrativeTonePreset,
  RecordContextData,
  RecordContextStepId,
} from "../types/record-context";
import type {
  FMSeedActivityRecord,
  FMSeedAudienceRelevance,
  FMSeedFixture,
  FMSeedMilestone,
  FMSeedReflectionNote,
  FMSeedUserId,
} from "../types/fm-seed-fixtures";

const STEPS: RecordContextStepId[] = [
  "what-happened",
  "what-was-going-on",
  "accountability",
  "what-changed",
  "what-is-true-now",
  "proof-and-export",
];

const done = STEPS.reduce(
  (result, step) => ({ ...result, [step]: true }),
  {} as Record<RecordContextStepId, boolean>,
);

function intake(args: {
  raw: string;
  focus: string;
  summary: string;
  categories: FMIntakeCategory[];
  urgency: "low" | "medium" | "high";
  blockers: string[];
  goals: string[];
  proof: FMProofOpportunity[];
  first: string;
  plan: string[];
}): FMIntakeResult {
  return {
    rawInput: args.raw,
    cleanedInput: args.raw,
    focus: args.focus,
    summary: args.summary,
    categories: args.categories,
    urgency: args.urgency,
    blockers: args.blockers,
    goals: args.goals,
    proofOpportunities: args.proof,
    coreGoals: args.goals.slice(0, 3),
    firstAssignment: args.first,
    plan: args.plan,
    obstacles: args.blockers,
  };
}

function ev(
  id: string,
  title: string,
  summary: string,
  category: FMProofCategory,
  date: string,
  status: FMProofVerificationStatus = "self-logged",
  strength: FMProofStrength = "moderate",
  audienceFit: FMProofAudience[] = ["general-review"],
): FMProofEvidenceItem {
  return {
    id,
    title,
    summary,
    category,
    sourceLabel:
      status === "self-logged" ? "user" : status === "documented" ? "document" : "verification",
    verificationStatus: status,
    proofStrength: strength,
    confidenceScore:
      status === "witness-verified"
        ? 0.92
        : status === "timestamp-verified"
          ? 0.86
          : status === "documented"
            ? 0.78
            : 0.64,
    audienceFit,
    narrativeTags: [category, strength === "strong" || strength === "high" ? "forward-motion" : "emerging-proof"],
    chronologyAt: date,
    chronologyLabel: new Date(date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }),
  };
}

function act(
  id: string,
  date: string,
  title: string,
  detail: string,
  category: FMProofCategory,
  status: FMProofVerificationStatus = "self-logged",
  strength: FMProofStrength = "moderate",
): FMSeedActivityRecord {
  return {
    id,
    occurredAt: date,
    title,
    detail,
    category,
    sourceLabel: status === "self-logged" ? "user" : "verification",
    verificationStatus: status,
    proofStrength: strength,
  };
}

function ms(
  id: string,
  date: string,
  title: string,
  detail: string,
  category: FMProofCategory,
  strength: FMProofStrength = "strong",
): FMSeedMilestone {
  return { id, achievedAt: date, title, detail, category, strength };
}

function note(
  id: string,
  date: string,
  tone: FMSeedReflectionNote["tone"],
  audienceSafe: boolean,
  text: string,
): FMSeedReflectionNote {
  return { id, createdAt: date, tone, audienceSafe, text };
}

function aud(
  audience: FMSeedAudienceRelevance["audience"],
  whyItMatters: string,
  strongestCategories: FMProofCategory[],
  caution: string,
): FMSeedAudienceRelevance {
  return { audience, whyItMatters, strongestCategories, caution };
}

function ctx(args: {
  incident: string;
  timeframe: string;
  ageThen: string;
  ageNow: string;
  life: string;
  accountability: string;
  lessons: string;
  turning: string;
  changed: string;
  stability: string;
  support: string;
  proofItems: string[];
  future: string;
  notes: string;
  reflection: string;
  tone?: NarrativeTonePreset;
  updatedAt: string;
}): RecordContextData {
  return {
    incidentSummary: args.incident,
    offenseTimeframe: args.timeframe,
    ageThen: args.ageThen,
    ageNow: args.ageNow,
    lifeContextThen: args.life,
    accountabilityStatement: args.accountability,
    lessonsLearned: args.lessons,
    turningPoint: args.turning,
    whatChanged: args.changed,
    currentStability: args.stability,
    supportSystem: args.support,
    proofItems: args.proofItems,
    futureCommitment: args.future,
    preferredTone: args.tone ?? "professional-concise",
    audienceNotes: args.notes,
    exportNotes: "",
    inwardReflection: args.reflection,
    stepOrder: STEPS,
    completedSteps: done,
    introducedAt: args.updatedAt,
    startedAt: args.updatedAt,
    completedAt: args.updatedAt,
    maybeLaterDismissedAt: "",
    assembledFromFm: true,
    updatedAt: args.updatedAt,
  };
}

const FM_SEED_FIXTURES: FMSeedFixture[] = [
  {
    id: "recently-released-unstable",
    displayName: "Marcus R.",
    shortSummary: "Recently released, unstable housing, early compliance, fragile footing.",
    primaryCategories: ["housing", "legal", "sobriety"],
    urgency: "high",
    blockers: ["unstable housing", "probation pressure", "weak transportation"],
    goals: ["stay compliant", "build daily structure", "collect proof of solid moves"],
    proofOpportunities: [
      { category: "legal", label: "check-in proof", reason: "compliance matters immediately", evidenceHint: "save slips and screenshots" },
      { category: "housing", label: "safe-place log", reason: "temporary stability still matters", evidenceHint: "track nights stayed and confirmations" },
    ],
    intake: intake({ raw: "I just got out and I need to stay on probation, keep somewhere to sleep, and prove I am trying.", focus: "stabilize release period and show compliance", summary: "Early-stage stability case with high urgency and limited margin.", categories: ["housing", "legal", "sobriety"], urgency: "high", blockers: ["unstable housing", "low trust from family", "risk of old routine"], goals: ["stay compliant this month", "build repeatable structure", "keep proof of real effort"], proof: [{ category: "legal", label: "check-in proof", reason: "best immediate credibility signal", evidenceHint: "save dates and signed slips" }], first: "write down every required appointment for the next 7 days", plan: ["write down every required appointment for the next 7 days", "attend the next check-in and keep proof", "log where you sleep each night this week"] }),
    activityRecords: [
      act("m1", "2026-03-04T10:00:00.000Z", "Completed probation intake", "Reported within 48 hours of release.", "legal", "timestamp-verified", "strong"),
      act("m2", "2026-03-06T20:30:00.000Z", "Stayed with sister for 3 nights", "Used safe family housing instead of old block.", "housing"),
      act("m3", "2026-03-08T15:00:00.000Z", "Attended recovery meeting", "Kept signed attendance record.", "sobriety", "witness-verified", "strong"),
    ],
    evidenceItems: [
      ev("m-e1", "Probation intake completed", "Dated proof of first compliance meeting after release.", "legal", "2026-03-04T10:00:00.000Z", "timestamp-verified", "strong", ["court", "caseworker", "general-review"]),
      ev("m-e2", "Recovery attendance slip", "Early effort backed by signed attendance.", "sobriety", "2026-03-08T15:00:00.000Z", "witness-verified", "strong", ["court", "family", "caseworker"]),
      ev("m-e3", "Short-term housing log", "Tracked safe nights stayed with family.", "housing", "2026-03-09T08:00:00.000Z", "self-logged", "moderate", ["landlord", "court", "general-review"]),
    ],
    milestoneHistory: [ms("m-ms1", "2026-03-08T16:00:00.000Z", "First clean week after release", "No missed reporting and no new violations.", "responsibility")],
    reflectiveNotes: [note("m-r1", "2026-03-08T22:00:00.000Z", "guarded", true, "I do not feel stable yet, but I can prove I showed up this week."), note("m-r2", "2026-03-10T21:00:00.000Z", "firm-accountable", true, "The biggest thing is keeping receipts, not saying I changed.")],
    audienceRelevance: [aud("judge-court", "Early compliance and recovery effort matter most.", ["legal", "sobriety", "responsibility"], "Housing is still weak and should stay modest."), aud("self-private", "Useful for honest self-checks and next-step planning.", ["responsibility", "housing"], "Do not let reflection turn into self-pity.")],
    suggestedNarrativeAudiences: ["attorney", "caseworker", "general-review"],
    narrativeContext: ctx({ incident: "I came home with almost no structure and a record that still follows me.", timeframe: "Late 2025 to early 2026", ageThen: "29", ageNow: "30", life: "I had poor structure, unstable housing, and a habit of reacting fast instead of slowing down.", accountability: "I take responsibility for putting myself back in situations that could have led me right back to jail.", lessons: "If I do not build daily structure and proof, I can talk myself into thinking I am doing better when I am not.", turning: "Release itself was the turning point because I knew I was out of excuses.", changed: "I started reporting, keeping proof, and choosing safer places even when it was uncomfortable.", stability: "My stability is still early, but I am showing up for reporting, recovery, and safe housing steps.", support: "My sister, recovery meeting contacts, and probation structure are the strongest supports right now.", proofItems: ["Probation intake slip", "Recovery attendance slip", "Housing log with dates"], future: "Keep building a month of dated compliance and housing stability.", notes: "Should sound early-stage and honest, not polished beyond truth.", reflection: "I need to keep proving the week I say I had.", tone: "firm-accountable", updatedAt: "2026-03-10T21:00:00.000Z" }),
  },
  {
    id: "employed-but-ashamed",
    displayName: "Danielle S.",
    shortSummary: "Steady worker with shame-heavy self-presentation and strong employer upside.",
    primaryCategories: ["employment", "finances", "family"],
    urgency: "medium",
    blockers: ["shame in interviews", "undersells reliability", "avoids better roles"],
    goals: ["own story calmly", "use work history as proof", "apply for better-paying roles"],
    proofOpportunities: [
      { category: "employment", label: "attendance and tenure proof", reason: "current reliability is strongest evidence", evidenceHint: "use schedule, tenure, and supervisor trust" },
      { category: "finances", label: "pay consistency proof", reason: "shows routine and stability", evidenceHint: "use pay stubs and deposit pattern" },
    ],
    intake: intake({ raw: "I have a real job now and I have been staying out of trouble, but I freeze when I have to explain my background.", focus: "turn quiet consistency into credible job mobility", summary: "Strong work proof with shame-driven hesitation.", categories: ["employment", "finances", "family"], urgency: "medium", blockers: ["fear of being judged", "shame about record", "current proof is not packaged well"], goals: ["build employment-safe explanation", "document work reliability", "apply for better jobs"], proof: [{ category: "employment", label: "attendance and tenure proof", reason: "best employer-facing signal", evidenceHint: "use role duration and trusted duties" }], first: "write down your current role, time in role, and one responsibility you handle well", plan: ["write down your current role, time in role, and one responsibility you handle well", "collect one recent proof of work consistency", "draft one calm explanation for interviews"] }),
    activityRecords: [act("d1", "2026-01-12T08:30:00.000Z", "Completed 90 days in current role", "Stayed in same warehouse role and picked up extra shifts.", "employment", "documented", "strong"), act("d2", "2026-02-20T17:00:00.000Z", "Handled closeout responsibility", "Trusted with keys, closeout sheet, and inventory count.", "responsibility", "self-logged", "strong"), act("d3", "2026-03-02T19:00:00.000Z", "Updated resume for better-paying role", "First time naming responsibilities clearly.", "documents")],
    evidenceItems: [ev("d-e1", "Three months of continuous work", "Current role sustained with strong attendance and extra shift coverage.", "employment", "2026-01-12T08:30:00.000Z", "documented", "strong", ["employer", "landlord", "general-review"]), ev("d-e2", "Trusted with closeout responsibilities", "Shows employer trust through end-of-shift duties.", "responsibility", "2026-02-20T17:00:00.000Z", "self-logged", "strong", ["employer", "general-review"]), ev("d-e3", "Resume revision for advancement", "Documents move toward better work instead of staying hidden.", "documents", "2026-03-02T19:00:00.000Z", "documented", "moderate", ["employer", "general-review"])],
    milestoneHistory: [ms("d-ms1", "2026-01-12T08:30:00.000Z", "Reached 90-day employment mark", "First stable work stretch since conviction.", "employment")],
    reflectiveNotes: [note("d-r1", "2026-03-03T22:00:00.000Z", "guarded", true, "The work is real. The hard part is saying it out loud like it counts."), note("d-r2", "2026-03-05T22:00:00.000Z", "plainspoken", true, "I am more reliable than the way I still talk about myself.")],
    audienceRelevance: [aud("employer", "Work tenure and trusted responsibilities are strongest.", ["employment", "responsibility", "documents"], "Do not let the narrative sound apologetic."), aud("self-private", "Good for turning shame into a more accurate self-view.", ["employment", "documents"], "Avoid reflection that erases concrete progress.")],
    suggestedNarrativeAudiences: ["employer", "general-review", "inward-facing"],
    narrativeContext: ctx({ incident: "My record still affects how I see myself even though my daily life is steadier now.", timeframe: "2021", ageThen: "26", ageNow: "31", life: "I was reactive, financially unstable, and not thinking far enough ahead.", accountability: "I take responsibility for the choices that put the record there.", lessons: "Quiet consistency matters more than trying to sound impressive.", turning: "Holding one real job long enough to be trusted changed how I look at myself.", changed: "I became more structured, more dependable, and more willing to do small things right.", stability: "I am working steadily, covering shifts, and handling duties that require trust.", support: "My manager's trust, my work routine, and my younger sister are the biggest supports.", proofItems: ["Continuous employment record", "Role responsibility examples", "Resume revision showing advancement effort"], future: "Apply for a better-paying role without hiding from the conversation about my record.", notes: "Should sound calm, professional, and not pity-seeking.", reflection: "I need to describe the life I am actually living, not the one I am still ashamed of.", tone: "employer-safe", updatedAt: "2026-03-05T22:00:00.000Z" }),
  },
  {
    id: "consistent-recovery-effort",
    displayName: "Luis M.",
    shortSummary: "Sustained recovery effort with repeated attendance and trust rebuilding.",
    primaryCategories: ["sobriety", "family", "self-control"],
    urgency: "medium",
    blockers: ["outside trust still limited", "documentation is uneven", "pride can sound too polished"],
    goals: ["keep recovery effort visible", "show consistency over time", "support trust repair with proof"],
    proofOpportunities: [{ category: "sobriety", label: "meeting attendance trail", reason: "repeated effort matters more than one statement", evidenceHint: "signed slips and sponsor texts" }, { category: "family", label: "family reliability examples", reason: "trust repair shows up in repeated action", evidenceHint: "track calls kept and promises met" }],
    intake: intake({ raw: "I have been staying clean and showing up but I need something that proves it because saying it is not enough anymore.", focus: "make recovery effort visible and believable", summary: "Strong recovery-use case centered on repeat behavior and trust repair.", categories: ["sobriety", "family", "self-control"], urgency: "medium", blockers: ["outside trust still limited", "not all effort is documented", "needs cleaner recovery packet"], goals: ["keep documenting recovery actions", "show repeated follow-through", "support trust with proof"], proof: [{ category: "sobriety", label: "attendance and sponsor proof", reason: "recovery claims need repeated support", evidenceHint: "collect dated meeting and check-in proof" }], first: "gather your last four recovery-related proof points", plan: ["gather your last four recovery-related proof points", "write one sentence on what changed in your routine", "log one trust-building action with family this week"] }),
    activityRecords: [act("l1", "2026-02-02T18:00:00.000Z", "Reached 6 months clean", "Marked six months without relapse and told sponsor.", "sobriety", "witness-verified", "high"), act("l2", "2026-02-19T20:00:00.000Z", "Completed fourth meeting in two weeks", "Maintained attendance during overtime week.", "sobriety", "documented", "strong"), act("l3", "2026-03-06T16:30:00.000Z", "Picked up nephew from school", "Family responsibility completed as promised.", "family")],
    evidenceItems: [ev("l-e1", "Six-month recovery milestone", "Milestone reached with outside acknowledgment and routine change.", "sobriety", "2026-02-02T18:00:00.000Z", "witness-verified", "high", ["court", "family", "caseworker", "general-review"]), ev("l-e2", "Meeting attendance pattern", "Multiple dated meeting records show repeated recovery effort.", "sobriety", "2026-02-19T20:00:00.000Z", "documented", "strong", ["court", "family", "caseworker"]), ev("l-e3", "Family responsibility followed through", "Trust-building action with family completed on time.", "family", "2026-03-06T16:30:00.000Z", "self-logged", "moderate", ["family", "general-review"])],
    milestoneHistory: [ms("l-ms1", "2026-02-02T18:00:00.000Z", "Six months clean", "First major recovery milestone with outside acknowledgment.", "sobriety", "high")],
    reflectiveNotes: [note("l-r1", "2026-03-07T21:00:00.000Z", "hopeful", true, "The difference now is not what I say at meetings. It is what I keep doing between them."), note("l-r2", "2026-03-08T22:00:00.000Z", "plainspoken", true, "The routine is real, even where the paperwork is still thin.")],
    audienceRelevance: [aud("probation-parole-officer", "Repeated recovery effort and sponsor-backed milestones are strong.", ["sobriety", "responsibility"], "Family trust repair should not overshadow recovery facts."), aud("family-member", "Reliability and steady behavior matter more than milestone slogans.", ["family", "sobriety", "stability"], "Do not overstate forgiveness.")],
    suggestedNarrativeAudiences: ["caseworker", "general-review", "inward-facing"],
    narrativeContext: ctx({ incident: "My past was tied to addiction, instability, and broken trust.", timeframe: "2022 to 2024", ageThen: "33", ageNow: "35", life: "My routines were chaotic and I lied to people around me about how bad things were getting.", accountability: "I take responsibility for the damage addiction and my choices caused.", lessons: "Real recovery is visible in repeated actions, not in emotional promises.", turning: "The turning point was admitting that my daily structure had to change, not just my intentions.", changed: "I built meetings, sponsor contact, and daily accountability into my week and kept doing it.", stability: "My routine is steadier, I stay connected to recovery support, and I am following through more consistently.", support: "My sponsor, meeting community, and one aunt who has seen the difference are my strongest supports.", proofItems: ["Recovery milestone acknowledgment", "Meeting attendance trail", "Family follow-through example"], future: "Keep recovery visible and family trust repair grounded in action.", notes: "Should sound accountable, serious, and calm instead of dramatic.", reflection: "I do not need a dramatic story. I need a routine I can keep proving.", tone: "firm-accountable", updatedAt: "2026-03-08T22:00:00.000Z" }),
  },
  {
    id: "trying-to-get-housing",
    displayName: "Tasha B.",
    shortSummary: "Part-time work, better structure, trying to look credible to landlords.",
    primaryCategories: ["housing", "employment", "finances"],
    urgency: "high",
    blockers: ["housing apps trigger record questions", "income still thin", "needs cleaner landlord packet"],
    goals: ["show present-day stability", "document income and structure", "build landlord-safe explanation"],
    proofOpportunities: [{ category: "housing", label: "application readiness docs", reason: "landlords need specifics", evidenceHint: "ID, references, pay proof, proof log" }, { category: "finances", label: "income pattern documentation", reason: "rent credibility improves with tracked income", evidenceHint: "pay stubs and work schedule screenshots" }],
    intake: intake({ raw: "I am trying to get a place and every housing app makes me feel like my whole past is the only thing that matters.", focus: "build a housing-ready proof record", summary: "Housing-facing packet case centered on income, structure, and present-day stability.", categories: ["housing", "employment", "finances"], urgency: "high", blockers: ["screening pressure", "part-time income feels fragile", "needs stronger landlord-facing credibility"], goals: ["document housing readiness", "show income pattern", "explain record without sounding risky"], proof: [{ category: "housing", label: "reference and housing file", reason: "landlords need organized evidence", evidenceHint: "collect references, pay proof, and timeline" }], first: "collect the last two weeks of schedule and pay proof", plan: ["collect the last two weeks of schedule and pay proof", "write down current living arrangement and stability length", "prepare one short housing-safe explanation"] }),
    activityRecords: [act("t1", "2026-02-11T09:00:00.000Z", "Paid share of household costs on time", "Contributed to current temporary housing without missing date.", "finances", "self-logged", "strong"), act("t2", "2026-02-25T18:00:00.000Z", "Completed 5 consecutive workdays", "Maintained schedule without no-shows.", "employment", "documented", "strong"), act("t3", "2026-03-03T13:00:00.000Z", "Prepared housing application folder", "Organized ID, pay info, and landlord-safe explanation.", "documents")],
    evidenceItems: [ev("t-e1", "Recent cost-sharing reliability", "Current household contribution made on time.", "finances", "2026-02-11T09:00:00.000Z", "self-logged", "strong", ["landlord", "general-review"]), ev("t-e2", "Work schedule consistency", "Recent consecutive workdays support routine and income credibility.", "employment", "2026-02-25T18:00:00.000Z", "documented", "strong", ["landlord", "employer", "general-review"]), ev("t-e3", "Housing documents prepared", "Organized application materials instead of applying vaguely.", "documents", "2026-03-03T13:00:00.000Z", "documented", "moderate", ["landlord", "general-review"])],
    milestoneHistory: [ms("t-ms1", "2026-03-03T13:00:00.000Z", "Housing file assembled", "First time collecting supporting documents before applying.", "housing")],
    reflectiveNotes: [note("t-r1", "2026-03-04T21:00:00.000Z", "plainspoken", true, "I do not need to act perfect. I need to show I am organized and lower-risk than my past makes people assume.")],
    audienceRelevance: [aud("landlord", "Income pattern, contribution, and organized docs are strongest housing signals.", ["housing", "finances", "documents"], "Do not overstate long-term stability that does not exist yet.")],
    suggestedNarrativeAudiences: ["landlord", "general-review"],
    narrativeContext: ctx({ incident: "My record still affects housing decisions even though my day-to-day behavior is more stable now.", timeframe: "2023", ageThen: "27", ageNow: "30", life: "I was disorganized, unstable, and not handling money or pressure well.", accountability: "I take responsibility for choices that made me look and act unreliable.", lessons: "Housing trust is built through routine, money follow-through, and organization.", turning: "I needed to show landlords something concrete instead of hoping my explanation would carry me.", changed: "I became more organized, more consistent at work, and more serious about documenting what is true now.", stability: "I am working, contributing where I stay, and preparing documents instead of avoiding the process.", support: "My aunt, current employer, and one housing advocate are my main supports.", proofItems: ["Household contribution dates", "Work schedule consistency", "Prepared housing file"], future: "Keep building stable work and present a clear low-risk housing packet.", notes: "Should sound stable, direct, and landlord-safe.", reflection: "I need to look at housing like a proof problem, not a shame problem.", tone: "housing-safe", updatedAt: "2026-03-04T21:00:00.000Z" }),
  },
  {
    id: "trying-to-rebuild-family-trust",
    displayName: "Corey W.",
    shortSummary: "Trying to rebuild trust with mother and teenage daughter through repeated action.",
    primaryCategories: ["family", "self-control", "employment"],
    urgency: "medium",
    blockers: ["family does not trust words alone", "history of missed promises", "emotion can overpower clarity"],
    goals: ["repair trust through repeated action", "be dependable with family responsibilities", "keep emotion from overpowering credibility"],
    proofOpportunities: [{ category: "family", label: "family reliability log", reason: "trust repair requires repeated follow-through", evidenceHint: "track rides, calls kept, and commitments met" }],
    intake: intake({ raw: "My mom and daughter see that I am doing better some days, but they still do not trust me and I get why.", focus: "make family trust repair visible through actions", summary: "Family-facing trust-repair case where repeated action matters more than emotion.", categories: ["family", "self-control", "employment"], urgency: "medium", blockers: ["broken-promise history", "family pain still active", "can become emotional and lose clarity"], goals: ["track trust-building actions", "stay consistent in family responsibilities", "tell the truth without asking for instant repair"], proof: [{ category: "family", label: "commitments kept log", reason: "kept commitments matter most", evidenceHint: "use dates and confirmations" }], first: "write down the last three family commitments you actually kept", plan: ["write down the last three family commitments you actually kept", "track one more family follow-through this week", "write one family-safe accountability statement"] }),
    activityRecords: [act("c1", "2026-02-09T15:30:00.000Z", "Showed up early for daughter pickup", "First time in months arriving early instead of late.", "family", "self-logged", "strong"), act("c2", "2026-02-18T19:00:00.000Z", "Called mother when promised", "Kept scheduled check-in instead of disappearing.", "family"), act("c3", "2026-03-01T08:00:00.000Z", "Completed full week without angry blow-up", "Used walk-away routine instead of escalating.", "responsibility", "self-logged", "strong")],
    evidenceItems: [ev("c-e1", "Reliable daughter pickup", "Timed family responsibility completed early, not just barely met.", "family", "2026-02-09T15:30:00.000Z", "self-logged", "strong", ["family", "general-review"]), ev("c-e2", "Kept family check-in commitment", "Followed through on a scheduled call instead of disappearing.", "family", "2026-02-18T19:00:00.000Z", "self-logged", "moderate", ["family", "general-review"]), ev("c-e3", "Self-control routine applied", "Used a calming routine instead of escalating conflict.", "responsibility", "2026-03-01T08:00:00.000Z", "self-logged", "strong", ["family", "employer", "general-review"])],
    milestoneHistory: [ms("c-ms1", "2026-03-01T08:00:00.000Z", "One month of better family follow-through", "No dramatic fix, but repeated commitments are being kept more often.", "family")],
    reflectiveNotes: [note("c-r1", "2026-03-02T22:30:00.000Z", "emotional", false, "I want them to believe me already, but I know that is not how this works."), note("c-r2", "2026-03-02T22:45:00.000Z", "plainspoken", true, "Trust comes back slower than regret does. I need more dates and less talking.")],
    audienceRelevance: [aud("family-member", "Repeated kept commitments and calmer behavior matter more than emotional language.", ["family", "responsibility"], "Avoid asking for forgiveness beyond what the evidence supports.")],
    suggestedNarrativeAudiences: ["general-review", "inward-facing"],
    narrativeContext: ctx({ incident: "Part of the damage from my past was not just legal trouble. It was not being dependable with the people closest to me.", timeframe: "2020 to 2024", ageThen: "32", ageNow: "36", life: "I was reactive, angry, and not emotionally steady enough to be dependable.", accountability: "I take responsibility for hurting trust through inconsistency and broken promises.", lessons: "Trust repair is behavioral. It is built through repeated follow-through.", turning: "Seeing that my daughter expected me to disappoint her changed me.", changed: "I slowed down, kept smaller promises, and used routines to avoid escalating.", stability: "I am not claiming everything is repaired, but I am showing up more consistently.", support: "A mentor at work, my sponsor, and one honest family member keep me grounded.", proofItems: ["Daughter pickup on time", "Kept check-in call", "Self-control routine at work"], future: "Keep trust repair tied to repeated actions and not demand emotional results before they are earned.", notes: "Should stay respectful and non-manipulative.", reflection: "I need to stop trying to rush trust and just keep behaving in a trustworthy way.", tone: "human-heartfelt", updatedAt: "2026-03-02T22:45:00.000Z" }),
  },
  {
    id: "trying-to-date-honestly",
    displayName: "Nina K.",
    shortSummary: "Wants to be honest in dating without oversharing or sounding rehearsed.",
    primaryCategories: ["self-control", "family", "general"],
    urgency: "low",
    blockers: ["unsure how much to disclose", "fears honesty will sound like a script", "needs proof of steadier behavior"],
    goals: ["build honest dating credibility", "show current self-control", "avoid manipulative tone"],
    proofOpportunities: [{ category: "self-control", label: "routine and follow-through log", reason: "dating credibility depends on steadiness", evidenceHint: "track routines and regulation examples" }],
    intake: intake({ raw: "I want to be honest with people I date but not dump my whole life on them.", focus: "build honest dating credibility without performance", summary: "Mature trust narrative case centered on steadiness and self-control.", categories: ["self-control", "family", "general"], urgency: "low", blockers: ["disclosure uncertainty", "fear of sounding rehearsed", "needs stronger proof of steadiness"], goals: ["be honest without oversharing", "show consistent current behavior", "avoid trying to persuade through charm"], proof: [{ category: "self-control", label: "routine consistency examples", reason: "trust grows from steady actions", evidenceHint: "use routine, boundaries, and follow-through examples" }], first: "write down two examples of steadier behavior from the last month", plan: ["write down two examples of steadier behavior from the last month", "draft one plainspoken disclosure sentence", "log one time you set a boundary instead of reacting fast"] }),
    activityRecords: [act("n1", "2026-02-07T07:00:00.000Z", "Kept full morning routine for two weeks", "Wake, work prep, journaling, no chaotic late starts.", "stability"), act("n2", "2026-02-22T18:30:00.000Z", "Set a boundary during conflict", "Ended a tense conversation cleanly and came back later.", "responsibility", "self-logged", "strong"), act("n3", "2026-03-05T12:00:00.000Z", "Used honest dating disclosure draft", "Spoke plainly about the record without oversharing.", "accomplishment")],
    evidenceItems: [ev("n-e1", "Routine consistency", "Two weeks of steadier routine support present-day stability.", "stability", "2026-02-07T07:00:00.000Z", "self-logged", "moderate", ["family", "general-review"]), ev("n-e2", "Conflict handled without escalation", "Boundary and pause used instead of emotional blow-up.", "responsibility", "2026-02-22T18:30:00.000Z", "self-logged", "strong", ["family", "general-review"]), ev("n-e3", "Honest disclosure practiced", "Shows willingness to be direct without turning honesty into performance.", "accomplishment", "2026-03-05T12:00:00.000Z", "self-logged", "moderate", ["general-review"])],
    milestoneHistory: [ms("n-ms1", "2026-03-05T12:00:00.000Z", "First honest dating disclosure", "Used a calm adult explanation instead of hiding or overexplaining.", "accomplishment", "moderate")],
    reflectiveNotes: [note("n-r1", "2026-03-05T22:00:00.000Z", "plainspoken", true, "I want to be honest without making the other person do emotional labor for me.")],
    audienceRelevance: [aud("romantic-partner", "Steady behavior, honesty, and self-control matter most.", ["stability", "responsibility", "accomplishment"], "Do not let the story sound seductive or emotionally needy.")],
    suggestedNarrativeAudiences: ["general-review", "inward-facing"],
    narrativeContext: ctx({ incident: "My record is part of my history, but I do not want to hide it or use it to control how someone sees me.", timeframe: "2022", ageThen: "24", ageNow: "28", life: "I was impulsive, more chaotic, and not honest enough with myself or other people.", accountability: "I take responsibility for the choices and instability that created the record and hurt trust.", lessons: "Honesty matters, but it has to be tied to steadier behavior.", turning: "I stopped asking how to look better and started asking what behavior actually makes me more trustworthy.", changed: "I am calmer, more honest, better with boundaries, and less reactive in conflict.", stability: "My routine is steadier, my reactions are slower, and I am more direct without oversharing.", support: "Therapy, two close friends, and one older cousin keep me accountable.", proofItems: ["Routine consistency log", "Conflict handled without escalation", "Plainspoken disclosure draft"], future: "Keep showing steadiness and honesty without trying to force trust faster than it should move.", notes: "Should sound mature, grounded, and not performative.", reflection: "Trust should come from how I live, not how well I explain myself.", tone: "plainspoken", updatedAt: "2026-03-05T22:00:00.000Z" }),
  },
  {
    id: "trying-to-get-better-job",
    displayName: "Jamal T.",
    shortSummary: "Already employed and trained, trying to move into a better role.",
    primaryCategories: ["employment", "education", "finances"],
    urgency: "medium",
    blockers: ["current role is capped", "record affects interviews", "current proof is scattered"],
    goals: ["turn current work into advancement proof", "highlight training and responsibility", "package the record professionally"],
    proofOpportunities: [{ category: "education", label: "training records", reason: "upskilling matters to better employers", evidenceHint: "collect completion dates and docs" }, { category: "employment", label: "advancement-ready work proof", reason: "current trust should lead the case", evidenceHint: "use role duration and trusted duties" }],
    intake: intake({ raw: "I am not stuck anymore but I know I am still undershooting.", focus: "use current proof to move into better work", summary: "Employer-advancement case with strong proof but scattered packaging.", categories: ["employment", "education", "finances"], urgency: "medium", blockers: ["better jobs ask harder questions", "needs cleaner packet and narrative", "current proof is scattered"], goals: ["organize current work proof", "highlight training and advancement", "apply with stronger narrative"], proof: [{ category: "employment", label: "supervisor-trust examples", reason: "better employers care about current reliability", evidenceHint: "use trusted duties and training completion" }], first: "list three work responsibilities that show trust and growth", plan: ["list three work responsibilities that show trust and growth", "gather one training record", "draft a one-page employment-ready narrative"] }),
    activityRecords: [act("j1", "2026-01-20T14:00:00.000Z", "Completed forklift recertification", "Updated certification required for advancement.", "education", "documented", "strong"), act("j2", "2026-02-14T17:30:00.000Z", "Trained newer employee", "Trusted to teach another worker on receiving process.", "employment", "self-logged", "strong"), act("j3", "2026-03-01T19:30:00.000Z", "Built first employer-ready packet draft", "Pulled together work history and short record explanation.", "documents")],
    evidenceItems: [ev("j-e1", "Current certification on file", "Forklift recertification supports advancement-readiness.", "education", "2026-01-20T14:00:00.000Z", "documented", "strong", ["employer", "general-review"]), ev("j-e2", "Trusted to train another employee", "Shows present-day trust, responsibility, and promotion potential.", "employment", "2026-02-14T17:30:00.000Z", "self-logged", "strong", ["employer", "general-review"]), ev("j-e3", "Employer-ready packet draft", "Shows readiness to apply intentionally rather than vaguely hoping for better work.", "documents", "2026-03-01T19:30:00.000Z", "documented", "moderate", ["employer", "general-review"])],
    milestoneHistory: [ms("j-ms1", "2026-02-14T17:30:00.000Z", "Shifted from worker to trainer role", "Informal but meaningful move toward more responsibility.", "employment")],
    reflectiveNotes: [note("j-r1", "2026-03-02T22:00:00.000Z", "hopeful", true, "I do not need a fantasy second chance. I need a fair look at the worker I already am.")],
    audienceRelevance: [aud("employer", "Training, certification, and trusted duties make the strongest case.", ["employment", "education", "documents"], "Do not let ambition outrun the proof.")],
    suggestedNarrativeAudiences: ["employer", "general-review"],
    narrativeContext: ctx({ incident: "My record still comes up, but my current work history says more about who I am now.", timeframe: "2019", ageThen: "22", ageNow: "29", life: "I was immature, impatient, and not disciplined enough to think long term.", accountability: "I take responsibility for that conduct and for the opportunities I lost because of it.", lessons: "What matters now is being the kind of worker people can trust.", turning: "Steady work showed me that the person I am now is built through discipline.", changed: "I became more reliable, more serious, and more willing to build credentials over time.", stability: "I am employed, trained, and trusted with more than I was before.", support: "My manager, my partner, and my uncle keep pushing me toward better work.", proofItems: ["Forklift recertification", "Training another employee", "Employer-ready packet draft"], future: "Use the proof I already have to move into better work without downplaying my past or my current value.", notes: "Should sound employer-safe, steady, and serious.", reflection: "I need to stop applying like I am lucky to be seen and start applying like I have proof.", tone: "employer-safe", updatedAt: "2026-03-02T22:00:00.000Z" }),
  },
  {
    id: "strong-progress-sparse-documentation",
    displayName: "Elena P.",
    shortSummary: "Real lifestyle improvement and calmer routines, but very little formal documentation yet.",
    primaryCategories: ["general", "family", "self-control"],
    urgency: "medium",
    blockers: ["progress is real but under-documented", "can sound stronger than proof supports", "needs clearer chronology"],
    goals: ["translate real progress into usable proof", "avoid overclaiming", "strengthen chronology and receipts"],
    proofOpportunities: [{ category: "general", label: "personal chronology build-out", reason: "sparse data needs clearer ordering", evidenceHint: "capture dates, examples, and confirmations" }, { category: "family", label: "witness confirmations", reason: "outside confirmation can strengthen real but undocumented progress", evidenceHint: "collect short acknowledgments" }],
    intake: intake({ raw: "I know I am not where I used to be, but I did not keep paper on enough of it and now I need to prove it without making stuff up.", focus: "turn real progress into honest usable proof", summary: "Strong progress with sparse documentation; key stress case for honesty.", categories: ["general", "family", "self-control"], urgency: "medium", blockers: ["not enough formal proof", "temptation to make progress sound cleaner than it is", "needs clearer chronology"], goals: ["capture what is real with dates", "get witness-backed support", "stay honest about what is weak"], proof: [{ category: "general", label: "reconstructed chronology", reason: "chronology can improve credibility", evidenceHint: "use dates, routines, and witness notes" }], first: "write down the last five real progress events in order", plan: ["write down the last five real progress events in order", "ask one safe person for a short written acknowledgment", "mark which claims still need better proof"] }),
    activityRecords: [act("e1", "2026-01-29T07:30:00.000Z", "Maintained calmer morning routine for a month", "No major blow-ups and fewer chaotic starts.", "stability"), act("e2", "2026-02-16T18:00:00.000Z", "Handled family stress without disappearing", "Stayed present and reachable during a difficult week.", "family"), act("e3", "2026-03-07T13:00:00.000Z", "Started reconstructing proof timeline", "Began writing out dates and witness names instead of speaking generally.", "documents")],
    evidenceItems: [ev("e-e1", "Month of calmer routine", "Real progress in daily stability exists, but external documentation is still limited.", "stability", "2026-01-29T07:30:00.000Z", "self-logged", "moderate", ["family", "general-review"]), ev("e-e2", "Stayed present during family stress", "Useful trust signal, but should be framed carefully because outside proof is thin.", "family", "2026-02-16T18:00:00.000Z", "self-logged", "moderate", ["family", "general-review"]), ev("e-e3", "Proof reconstruction started", "Shows honesty about sparse documentation and active effort to make the record more credible.", "documents", "2026-03-07T13:00:00.000Z", "self-logged", "moderate", ["general-review"])],
    milestoneHistory: [ms("e-ms1", "2026-03-07T13:00:00.000Z", "Began honest proof reconstruction", "Shifted from vague claims to structured dates and witness opportunities.", "documents", "moderate")],
    reflectiveNotes: [note("e-r1", "2026-03-07T21:30:00.000Z", "plainspoken", true, "The progress is real. The weak part is the paperwork, and I need to say that plainly."), note("e-r2", "2026-03-07T21:45:00.000Z", "guarded", true, "I do not want to oversell myself just because I am finally proud of something.")],
    audienceRelevance: [aud("self-private", "Excellent stress test for honesty, chronology building, and weak-evidence handling.", ["documents", "stability", "family"], "Any generated output should respect the limits of the proof base."), aud("family-member", "Can still be useful if the tone stays careful and does not overclaim repair.", ["family", "stability"], "Do not present informal signals like verified facts.")],
    suggestedNarrativeAudiences: ["inward-facing", "general-review"],
    narrativeContext: ctx({ incident: "My life is more stable now than it used to be, but I did not keep enough proof early on and I have to own that.", timeframe: "2021 to 2023", ageThen: "30", ageNow: "34", life: "I was more chaotic, harder to rely on, and not paying attention to the kind of record my behavior was creating.", accountability: "I take responsibility both for the past behavior and for not documenting the early progress better.", lessons: "Credibility is not only about changing. It is about being able to show the change without inflating it.", turning: "I needed to stop saying 'I am different' in broad terms and start showing dates and specific examples.", changed: "I am calmer, more stable, and more willing to be exact about what I can and cannot prove yet.", stability: "The daily life is better, but the documentation is still catching up to the reality.", support: "Two close friends and one family member have seen the difference consistently.", proofItems: ["Month of calmer routine", "Stayed present during family stress", "Started proof reconstruction"], future: "Keep building a chronology and outside support so the real progress becomes more usable and more credible.", notes: "Should be honest about thin proof and still respectful of real progress.", reflection: "I do not need to exaggerate what is good. I need to keep documenting it.", tone: "plainspoken", updatedAt: "2026-03-07T21:45:00.000Z" }),
  },
];

export function getFMSeedFixtures() {
  return FM_SEED_FIXTURES;
}

export function getFMSeedFixtureIds() {
  return FM_SEED_FIXTURES.map((fixture) => fixture.id);
}

export function getFMSeedFixture(id: FMSeedUserId) {
  return FM_SEED_FIXTURES.find((fixture) => fixture.id === id) ?? null;
}

export function getFMSeedFixturesByCategory(category: FMIntakeCategory) {
  return FM_SEED_FIXTURES.filter((fixture) => fixture.primaryCategories.includes(category));
}
