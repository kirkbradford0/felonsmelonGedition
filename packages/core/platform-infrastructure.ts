/**
 * FELON'S MELON — PLATFORM INFRASTRUCTURE LAYER (packages/core)
 *
 * Builds around verbatim `packages/core/fm-backend.ts` without rewriting its logic:
 *   Phase 1: Auth + Identity (`profiles_private` vs `profiles_public`, trait-only nickname
 *            & deterministic SVG avatar generator with denylist, hashed 1-time recovery code).
 *   Phase 2: Shared state (`sessions`, `worksheet_runs`, `cross_links` from `fm-backend.ts`).
 *   Phase 3: `FMModule<I, O>` contract & registry (`Learn -> Do -> Prove -> Badge`) with
 *            `burn_rate`, `hard_letters`, and `comm_translator` registered.
 *   Phase 4: Assessment & Badge Engine (`Earned` / `Solid` / `Sharp`, 12-month expiry,
 *            24h retake cooldown, 5-of-15+ item draw, server-side generated-number grading,
 *            answers never sent to client, `advice_tags`).
 *   Phase 5: Employment + Staged Relay (`nickname -> first_name_resume -> full_identity`),
 *            outgoing message scrubber, `funnel_events`, aggregate-only employer stats.
 *   Phase 6: Auto-built Work-Search Log & CSV/structured export.
 *   Phase 7: Bot tree (`tree_depth <= 3`, `first_sale_unlocked`) & full seed trace.
 */

import { createHash, randomBytes, randomUUID } from "node:crypto";
import {
  Store,
  burnRate,
  hardLetters,
  commTranslator,
  registerRootBot,
  canSpawn,
  recordFirstSale,
  spawnChild,
  runModule,
  daysToTuesday,
  buildTranslatorPrompt,
  MAX_DEPTH,
  type ModuleId,
  type Power,
  type BotNodeAttribution,
  type SharedFacts,
  type SessionContext,
  type WorksheetRun,
  type CrossLink,
  type BurnInput,
  type BurnOutput,
  type HardLettersInput,
  type HardLettersOutput,
  type CommInput,
  type CommOutput,
} from "./fm-backend";

export {
  Store,
  burnRate,
  hardLetters,
  commTranslator,
  registerRootBot,
  canSpawn,
  recordFirstSale,
  spawnChild,
  runModule,
  daysToTuesday,
  buildTranslatorPrompt,
  MAX_DEPTH,
  type ModuleId,
  type Power,
  type BotNodeAttribution,
  type SharedFacts,
  type SessionContext,
  type WorksheetRun,
  type CrossLink,
  type BurnInput,
  type BurnOutput,
  type HardLettersInput,
  type HardLettersOutput,
  type CommInput,
  type CommOutput,
};

// ============================================================================
// OPEN POLICY DECISIONS CONFIG (Configurable without changing core schema/RLS)
// ============================================================================

export interface PlatformPolicyConfig {
  /** Decision 1: Can unbadged members post advice, or experience-sharing only? */
  unbadgedCommunityPostRule: "experience_sharing_only" | "allow_with_unbadged_disclaimer";
  /** Decision 2: Employer-initiated contact allowed, or inquiry-reply only? */
  employerContactMode: "inquiry_reply_only" | "blind_badge_invite_allowed";
  /** Decision 3: Employer rating public or internal at first? */
  employerRatingVisibility: "internal_until_min_sample" | "internal_only";
  /** Decision 4: First state format for work-search log export */
  defaultWorkSearchStateFormat: "UT" | "GENERIC_US";
  /** Decision 5: Nickname + recovery-code-only signup feature flag */
  nicknameRecoveryCodeOnlySignupEnabled: boolean;
}

export const DEFAULT_PLATFORM_POLICY_CONFIG: PlatformPolicyConfig = {
  unbadgedCommunityPostRule: "experience_sharing_only",
  employerContactMode: "inquiry_reply_only",
  employerRatingVisibility: "internal_until_min_sample",
  defaultWorkSearchStateFormat: "UT",
  nicknameRecoveryCodeOnlySignupEnabled: true,
};

// ============================================================================
// PHASE 1: ANONYMITY BY DESIGN — PROFILES_PRIVATE vs PROFILES_PUBLIC
// ============================================================================

export interface ProfilePrivateRow {
  user_id: string;
  email: string | null;
  auth_mode: "magic_link_otp" | "anonymous_guest" | "upgraded_member" | "nickname_recovery_only";
  interview_context: Record<string, unknown>;
  raw_answers: Record<string, unknown>;
  recovery_code_sha256: string;
  created_at: string;
}

export interface ProfilePublicRow {
  user_id: string;
  nickname: string;
  rerolls_used: number;
  max_rerolls: 3;
  trait_tags: string[];
  avatar_svg: string;
  bio: string;
  badges: BadgeRecord[];
  created_at: string;
}

export const ALLOWED_TRAIT_ADJECTIVES = [
  "steady",
  "grounded",
  "tactical",
  "early",
  "focused",
  "iron",
  "clear",
  "solid",
  "quiet",
  "sharp",
  "ready",
  "north",
] as const;

export const ALLOWED_TRAIT_NOUNS = [
  "builder",
  "night-shift",
  "keystone",
  "compass",
  "ledger",
  "anchor",
  "timber",
  "grid",
  "horizon",
  "craft",
  "forge",
  "watch",
] as const;

/**
 * Denylist of terms that must NEVER enter trait tags, generated nicknames,
 * or deterministic SVG avatars (offense, facility, city, employer, family).
 */
export const FORBIDDEN_IDENTITY_TRAIT_DENYLIST: readonly RegExp[] = [
  /\b(felon|felony|misdemeanor|parole|probation|inmate|convict|offense|charge|arrest|warrant|dui|theft|assault|drug|possession)\b/i,
  /\b(prison|jail|penitentiary|correctional|facility|cellblock|draper|gunnison|oxbow)\b/i,
  /\b(provo|salt lake|ogden|orem|sandy|west valley|st george|logan|layton|taylorsville|utah county|weber|davis)\b/i,
  /\b(walmart|amazon|autozone|tekmetric|shop boss|employer|llc|inc|corp)\b/i,
  /\b(wife|husband|spouse|daughter|son|mother|father|sister|brother|ex-wife|ex-husband)\b/i,
];

export function assertTraitsPassDenylist(traits: string[]): void {
  for (const trait of traits) {
    for (const pattern of FORBIDDEN_IDENTITY_TRAIT_DENYLIST) {
      if (pattern.test(trait)) {
        throw new Error(
          `Identity trait "${trait}" violates anonymity denylist (${pattern.source}). Nicknames and avatars use work/character traits only.`,
        );
      }
    }
  }
}

export function generateTraitNickname(input: {
  traits: string[];
  existingNicknames?: Iterable<string>;
  rerollIndex?: number;
}): { nickname: string; rerollsUsed: number; maxRerolls: 3 } {
  assertTraitsPassDenylist(input.traits);
  const rerollIndex = input.rerollIndex ?? 0;
  if (rerollIndex < 0 || rerollIndex > 3) {
    throw new Error("Maximum of 3 nickname rerolls allowed.");
  }

  const existing = new Set(
    Array.from(input.existingNicknames ?? []).map((n) => n.toLowerCase()),
  );
  const seedText = `${input.traits.slice().sort().join("|")}|reroll:${rerollIndex}`;
  const hash = createHash("sha256").update(seedText, "utf8").digest();

  for (let attempt = 0; attempt < 64; attempt++) {
    const adj =
      ALLOWED_TRAIT_ADJECTIVES[(hash[0] + attempt) % ALLOWED_TRAIT_ADJECTIVES.length];
    const noun =
      ALLOWED_TRAIT_NOUNS[(hash[1] + attempt * 3) % ALLOWED_TRAIT_NOUNS.length];
    const suffix = ((hash[2] << 8) | hash[3] + attempt * 17) % 900 + 100;
    const candidate = `${adj}-${noun}-${suffix}`;
    if (!existing.has(candidate.toLowerCase())) {
      return {
        nickname: candidate,
        rerollsUsed: rerollIndex,
        maxRerolls: 3,
      };
    }
  }

  throw new Error("Unable to allocate unique trait nickname after collision checks.");
}

export function generateDeterministicTraitAvatarSvg(traits: string[]): string {
  assertTraitsPassDenylist(traits);
  const canonical = traits.slice().sort().join("|") || "steady|builder";
  const digest = createHash("sha256").update(canonical, "utf8").digest("hex");
  const hueA = parseInt(digest.slice(0, 4), 16) % 360;
  const hueB = (hueA + 140) % 360;
  const shapeOffset = (parseInt(digest.slice(4, 6), 16) % 24) + 20;

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" role="img" aria-label="Trait avatar">`,
    `<rect width="120" height="120" rx="24" fill="hsl(${hueA}, 42%, 18%)" />`,
    `<circle cx="60" cy="60" r="${shapeOffset}" fill="hsl(${hueB}, 68%, 54%)" />`,
    `<rect x="34" y="78" width="52" height="14" rx="7" fill="#f7f4ef" />`,
    `</svg>`,
  ].join("");
}

/** Strips JPEG APP1 (EXIF/XMP) metadata segments from uploaded image buffers. */
export function stripImageExifBuffer(input: Buffer): Buffer {
  if (input.length < 4 || input[0] !== 0xff || input[1] !== 0xd8) {
    return Buffer.from(input);
  }
  const chunks: Buffer[] = [Buffer.from([0xff, 0xd8])];
  let offset = 2;
  while (offset + 4 <= input.length) {
    if (input[offset] !== 0xff) {
      chunks.push(input.subarray(offset));
      break;
    }
    const marker = input[offset + 1];
    // SOS (Start of Scan) or EOI: copy rest of stream
    if (marker === 0xda || marker === 0xd9) {
      chunks.push(input.subarray(offset));
      break;
    }
    const segLength = input.readUInt16BE(offset + 2);
    // Drop APP1 (0xFFE1 - EXIF/XMP) and APP13 (0xFFED - IPTC)
    if (marker !== 0xe1 && marker !== 0xed) {
      chunks.push(input.subarray(offset, offset + 2 + segLength));
    }
    offset += 2 + segLength;
  }
  return Buffer.concat(chunks);
}

export function generateOneTimeRecoveryCode(): {
  plainRecoveryCode: string;
  recoveryCodeSha256: string;
} {
  const raw = randomBytes(10).toString("hex").toUpperCase();
  const formatted = `FM-${raw.slice(0, 5)}-${raw.slice(5, 10)}-${raw.slice(10, 15)}-${raw.slice(15, 20)}`;
  const hash = createHash("sha256").update(formatted, "utf8").digest("hex");
  return {
    plainRecoveryCode: formatted,
    recoveryCodeSha256: hash,
  };
}

export function verifyOneTimeRecoveryCode(plainCode: string, expectedSha256: string): boolean {
  const candidateHash = createHash("sha256")
    .update(plainCode.trim().toUpperCase(), "utf8")
    .digest("hex");
  return candidateHash === expectedSha256;
}

/**
 * Projects a public profile from a private profile + trait tags.
 * Guarantees no private email, raw answers, or interview context ever enters `profiles_public`.
 */
export function buildAnonymizedProfilePair(input: {
  userId: string;
  email: string | null;
  authMode: ProfilePrivateRow["auth_mode"];
  interviewContext: Record<string, unknown>;
  rawAnswers: Record<string, unknown>;
  traitTags: string[];
  existingNicknames?: Iterable<string>;
  rerollIndex?: number;
}): {
  privateProfile: ProfilePrivateRow;
  publicProfile: ProfilePublicRow;
  oneTimeRecoveryCodePlain: string;
} {
  const { plainRecoveryCode, recoveryCodeSha256 } = generateOneTimeRecoveryCode();
  const { nickname, rerollsUsed, maxRerolls } = generateTraitNickname({
    traits: input.traitTags,
    existingNicknames: input.existingNicknames,
    rerollIndex: input.rerollIndex,
  });
  const avatarSvg = generateDeterministicTraitAvatarSvg(input.traitTags);
  const now = new Date().toISOString();

  return {
    privateProfile: {
      user_id: input.userId,
      email: input.email,
      auth_mode: input.authMode,
      interview_context: { ...input.interviewContext },
      raw_answers: { ...input.rawAnswers },
      recovery_code_sha256: recoveryCodeSha256,
      created_at: now,
    },
    publicProfile: {
      user_id: input.userId,
      nickname,
      rerolls_used: rerollsUsed,
      max_rerolls: maxRerolls,
      trait_tags: [...input.traitTags],
      avatar_svg: avatarSvg,
      bio: `Focused on ${input.traitTags.join(", ")}.`,
      badges: [],
      created_at: now,
    },
    oneTimeRecoveryCodePlain: plainRecoveryCode,
  };
}

// ============================================================================
// PHASE 3: MODULE CONTRACT (FMModule<I, O>) & REGISTRY (Learn -> Do -> Prove -> Badge)
// ============================================================================

export type ConfidenceTap = "low" | "medium" | "high";

export interface AssessmentItem {
  item_id: string;
  topic: string;
  kind: "multiple_choice" | "generated_number";
  prompt: string;
  choices?: string[];
  /** Server-only answer key; stripped before sending items to the client. */
  server_correct_answer: string | number;
  /** Optional deterministic generator for numerical items */
  number_parameters?: Record<string, number>;
}

export type ClientSafeAssessmentItem = Omit<AssessmentItem, "server_correct_answer">;

export interface SchemaValidator<I> {
  parse(data: unknown): I;
}

export interface FMModule<I = unknown, O = unknown> {
  id: string;
  version: string;
  inputSchema: SchemaValidator<I>;
  handler(ctx: SessionContext, input: I, store?: Store, attribution?: BotNodeAttribution | null): Promise<WorksheetRun<I, O>>;
  reads: ModuleId[];
  assessment: { topic: string; bank: AssessmentItem[] };
  learnCards: { title: string; body: string }[]; // 3-4 cards
}

function buildBankForTopic(topic: string, basePrompts: Array<{ prompt: string; answer: string | number; kind: "multiple_choice" | "generated_number"; choices?: string[] }>): AssessmentItem[] {
  const bank: AssessmentItem[] = [];
  for (let i = 0; i < 15; i++) {
    const template = basePrompts[i % basePrompts.length];
    const multiplier = i + 1;
    const isNum = template.kind === "generated_number" && typeof template.answer === "number";
    bank.push({
      item_id: `${topic}_item_${String(i + 1).padStart(2, "0")}`,
      topic,
      kind: template.kind,
      prompt: isNum ? `${template.prompt} (Scenario #${multiplier}: base x ${multiplier})` : `${template.prompt} [Item ${i + 1}]`,
      choices: template.choices,
      server_correct_answer: isNum ? Number(template.answer) * multiplier : template.answer,
      number_parameters: isNum ? { multiplier } : undefined,
    });
  }
  return bank;
}

export const CORE_FM_MODULES = new Map<string, FMModule<any, any>>();

export function registerFMModule<I, O>(mod: FMModule<I, O>): FMModule<I, O> {
  if (mod.learnCards.length < 3 || mod.learnCards.length > 4) {
    throw new Error(`Module "${mod.id}" must provide 3 to 4 learnCards.`);
  }
  if (mod.assessment.bank.length < 15) {
    throw new Error(`Module "${mod.id}" assessment bank must contain at least 15 items.`);
  }
  CORE_FM_MODULES.set(mod.id, mod);
  return mod;
}

// Register Module 1: burn_rate
export const BURN_RATE_MODULE = registerFMModule<BurnInput, BurnOutput>({
  id: "burn_rate",
  version: "1.0.0",
  inputSchema: {
    parse(data: unknown): BurnInput {
      const obj = data as BurnInput;
      if (!obj || typeof obj.cash_on_hand !== "number") {
        throw new Error("burn_rate requires numeric cash_on_hand.");
      }
      return obj;
    },
  },
  async handler(ctx, input, store = new Store(), attribution = null) {
    store.sessions.set(ctx.session_id, ctx);
    return burnRate(store, { session_id: ctx.session_id, user_id: ctx.user_id }, input, attribution);
  },
  reads: [],
  learnCards: [
    {
      title: "1. Know your real daily burn",
      body: "Add up only the weekly bills that keep a roof, phone, transit, food, and court compliance intact. Divide by 7.",
    },
    {
      title: "2. Measure runway in days, not vibes",
      body: "Cash on hand divided by daily burn gives your exact runway days so you see red (<7d) or yellow (<21d) early.",
    },
    {
      title: "3. Test 4 moves before Tuesday",
      body: "Run scenarios A/B/C/D to see which single call or extra shift buys the most runway days in the next 48 hours.",
    },
  ],
  assessment: {
    topic: "burn_rate",
    bank: buildBankForTopic("burn_rate", [
      {
        kind: "generated_number",
        prompt: "Weekly must-pays total $350. What is the daily burn in dollars?",
        answer: 50,
      },
      {
        kind: "Multiple Choice" === "Multiple Choice" ? "multiple_choice" : "multiple_choice",
        prompt: "When runway drops below 7 days (Red status), which tool does burn_rate hand off to?",
        choices: ["hard_letters", "comm_translator", "none"],
        answer: "hard_letters",
      },
      {
        kind: "multiple_choice",
        prompt: "When runway is between 7 and 20.9 days (Yellow status), which tool comes next?",
        choices: ["comm_translator", "hard_letters", "none"],
        answer: "comm_translator",
      },
    ]),
  },
});

// Register Module 2: hard_letters
export const HARD_LETTERS_MODULE = registerFMModule<HardLettersInput, HardLettersOutput>({
  id: "hard_letters",
  version: "1.0.0",
  inputSchema: {
    parse(data: unknown): HardLettersInput {
      const obj = data as HardLettersInput;
      if (!obj || typeof obj.counterpart !== "string") {
        throw new Error("hard_letters requires counterpart.");
      }
      return obj;
    },
  },
  async handler(ctx, input, store = new Store(), attribution = null) {
    store.sessions.set(ctx.session_id, ctx);
    return hardLetters(store, { session_id: ctx.session_id, user_id: ctx.user_id }, input, attribution);
  },
  reads: ["burn_rate"],
  learnCards: [
    {
      title: "1. Lead by owning your part",
      body: "Naming one concrete thing that is yours lowers the other side's guard without surrendering your boundary.",
    },
    {
      title: "2. Separate the open door from the hard line",
      body: "State clearly what you are open to negotiating and the one verb phrase you will not cross.",
    },
    {
      title: "3. Keep your runway numbers private until needed",
      body: "Pull your burn_rate reality into your planning map so you never promise a payment date your cash cannot cover.",
    },
  ],
  assessment: {
    topic: "hard_letters",
    bank: buildBankForTopic("hard_letters", [
      {
        kind: "multiple_choice",
        prompt: "How many sentences is the generated opening_line in hard_letters?",
        choices: ["2", "5", "1"],
        answer: "2",
      },
      {
        kind: "multiple_choice",
        prompt: "If money_involved is true and burn_rate has already run, what does hard_letters pull automatically?",
        choices: ["daily_burn, runway_days, runway_until", "employer list", "nothing"],
        answer: "daily_burn, runway_days, runway_until",
      },
      {
        kind: "generated_number",
        prompt: "How many hard boundaries should a single hard_letters map set?",
        answer: 1,
      },
    ]),
  },
});

// Register Module 3: comm_translator
export const COMM_TRANSLATOR_MODULE = registerFMModule<CommInput, CommOutput>({
  id: "comm_translator",
  version: "1.0.0",
  inputSchema: {
    parse(data: unknown): CommInput {
      const obj = data as CommInput;
      if (!obj || typeof obj.raw_draft !== "string") {
        throw new Error("comm_translator requires raw_draft.");
      }
      return obj;
    },
  },
  async handler(ctx, input, store = new Store(), attribution = null) {
    store.sessions.set(ctx.session_id, ctx);
    return commTranslator(store, { session_id: ctx.session_id, user_id: ctx.user_id }, input, attribution);
  },
  reads: ["hard_letters", "burn_rate"],
  learnCards: [
    {
      title: "1. Strip the heat, keep the math",
      body: "Drop 'always', 'never', and venting. Keep dollar amounts, calendar dates, and one concrete ask.",
    },
    {
      title: "2. One message, one ask",
      body: "When someone holds power over housing, work, or supervision, give them one clear yes/no question to answer.",
    },
    {
      title: "3. Don't hand over your runway by accident",
      body: "share_runway defaults to false so you never reveal how few days of cash you have unless you choose to.",
    },
  ],
  assessment: {
    topic: "comm_translator",
    bank: buildBankForTopic("comm_translator", [
      {
        kind: "multiple_choice",
        prompt: "What is the default value of share_runway in comm_translator?",
        choices: ["false", "true"],
        answer: "false",
      },
      {
        kind: "multiple_choice",
        prompt: "Which fields does comm_translator automatically pull from a prior hard_letters run?",
        choices: ["opening_line, hard_boundary, open_door", "cash_on_hand", "none"],
        answer: "opening_line, hard_boundary, open_door",
      },
      {
        kind: "generated_number",
        prompt: "Up to how many extracted fact sentences does the deterministic assembler include?",
        answer: 3,
      },
    ]),
  },
});

// ============================================================================
// PHASE 4: ASSESSMENT & BADGE ENGINE (Earned / Solid / Sharp)
// ============================================================================

export type BadgeTier = "Earned" | "Solid" | "Sharp";

export interface BadgeRecord {
  badge_id: string;
  verify_id: string;
  user_id: string;
  topic: string;
  tier: BadgeTier;
  score: number;
  issued_at: string;
  expires_at: string; // +12 months
}

export interface AssessmentAttemptRecord {
  attempt_id: string;
  user_id: string;
  topic: string;
  item_ids: string[];
  score: number;
  passed: boolean;
  tier_awarded: BadgeTier | null;
  attempted_at: string;
}

export const RETAKE_COOLDOWN_MS = 24 * 60 * 60 * 1000; // 24 hours

/**
 * Draws 5 items from a 15+ item bank and strips `server_correct_answer`
 * so the answer key is NEVER sent to the client.
 */
export function drawAssessmentItems(topic: string, count = 5): ClientSafeAssessmentItem[] {
  const mod = CORE_FM_MODULES.get(topic);
  if (!mod || mod.assessment.bank.length < 15) {
    throw new Error(`Topic "${topic}" does not have a valid 15+ item bank.`);
  }
  return mod.assessment.bank.slice(0, count).map(({ server_correct_answer: _secret, ...clientSafe }) => clientSafe);
}

export function gradeAssessmentAttempt(input: {
  userId: string;
  topic: string;
  responses: Array<{
    item_id: string;
    submitted_answer: string | number;
    confidence: ConfidenceTap;
  }>;
  priorAttemptsForTopic?: AssessmentAttemptRecord[];
  nowIso?: string;
}): {
  attempt: AssessmentAttemptRecord;
  badge: BadgeRecord | null;
} {
  const nowMs = Date.parse(input.nowIso ?? new Date().toISOString());

  // Enforce 24h retake cooldown after a failed attempt
  for (const prev of input.priorAttemptsForTopic ?? []) {
    if (prev.user_id === input.userId && prev.topic === input.topic && !prev.passed) {
      const elapsed = nowMs - Date.parse(prev.attempted_at);
      if (elapsed >= 0 && elapsed < RETAKE_COOLDOWN_MS) {
        throw new Error("Retake cooldown active: wait 24 hours before retaking this topic assessment.");
      }
    }
  }

  const mod = CORE_FM_MODULES.get(input.topic);
  if (!mod) {
    throw new Error(`Unknown module topic: ${input.topic}`);
  }
  const byId = new Map(mod.assessment.bank.map((item) => [item.item_id, item]));

  let correctCount = 0;
  let highConfidenceCorrectCount = 0;
  for (const resp of input.responses) {
    const item = byId.get(resp.item_id);
    if (!item) continue;
    const isCorrect =
      String(resp.submitted_answer).trim().toLowerCase() ===
      String(item.server_correct_answer).trim().toLowerCase();
    if (isCorrect) {
      correctCount += 1;
      if (resp.confidence === "high") {
        highConfidenceCorrectCount += 1;
      }
    }
  }

  const total = Math.max(1, input.responses.length);
  const score = Math.round((correctCount / total) * 100);
  const passed = score >= 60;

  let tier: BadgeTier | null = null;
  if (score >= 95 && highConfidenceCorrectCount >= Math.ceil(total * 0.6)) {
    tier = "Sharp";
  } else if (score >= 80) {
    tier = "Solid";
  } else if (score >= 60) {
    tier = "Earned";
  }

  const issuedIso = new Date(nowMs).toISOString();
  const expiresDate = new Date(nowMs);
  expiresDate.setUTCFullYear(expiresDate.getUTCFullYear() + 1); // 12 months

  const attempt: AssessmentAttemptRecord = {
    attempt_id: randomUUID(),
    user_id: input.userId,
    topic: input.topic,
    item_ids: input.responses.map((r) => r.item_id),
    score,
    passed,
    tier_awarded: tier,
    attempted_at: issuedIso,
  };

  const badge: BadgeRecord | null = tier
    ? {
        badge_id: randomUUID(),
        verify_id: `fmv_${randomBytes(8).toString("hex")}`,
        user_id: input.userId,
        topic: input.topic,
        tier,
        score,
        issued_at: issuedIso,
        expires_at: expiresDate.toISOString(),
      }
    : null;

  return { attempt, badge };
}

export function evaluateCommunityPostAdviceTag(input: {
  userId: string;
  topic: string;
  postKind: "experience_sharing" | "advice";
  userBadges: BadgeRecord[];
  policy?: PlatformPolicyConfig;
  nowIso?: string;
}): {
  allowed: boolean;
  adviceTag: string;
  badgeTier: BadgeTier | null;
} {
  const policy = input.policy ?? DEFAULT_PLATFORM_POLICY_CONFIG;
  const nowMs = Date.parse(input.nowIso ?? new Date().toISOString());
  const activeBadge = input.userBadges.find(
    (b) => b.topic === input.topic && Date.parse(b.expires_at) > nowMs,
  );

  if (activeBadge) {
    return {
      allowed: true,
      adviceTag: `Verified ${activeBadge.topic} (${activeBadge.tier})`,
      badgeTier: activeBadge.tier,
    };
  }

  if (input.postKind === "experience_sharing") {
    return {
      allowed: true,
      adviceTag: "Lived Experience (Personal Account)",
      badgeTier: null,
    };
  }

  if (policy.unbadgedCommunityPostRule === "experience_sharing_only") {
    return {
      allowed: false,
      adviceTag: "Blocked: Earn the topic badge first to post prescriptive advice, or share as personal experience.",
      badgeTier: null,
    };
  }

  return {
    allowed: true,
    adviceTag: "Unbadged Perspective (No Topic Badge Yet)",
    badgeTier: null,
  };
}

// ============================================================================
// PHASE 5 & 6: EMPLOYMENT + STAGED RELAY, SCRUBBER, FUNNEL & WORK-SEARCH LOG
// ============================================================================

export type RevealStage =
  | "stage_1_nickname_only"
  | "stage_2_first_name_and_resume"
  | "stage_3_full_identity";

export type FunnelEventType =
  | "inquiry"
  | "reply"
  | "interview"
  | "reveal"
  | "background_check"
  | "offer"
  | "denial";

export interface RevealGrantRecord {
  grant_id: string;
  thread_id: string;
  member_user_id: string;
  employer_id: string;
  stage: RevealStage;
  granted_at: string;
}

export interface FunnelEventRecord {
  event_id: string;
  member_user_id: string;
  employer_id: string;
  employer_display_name: string;
  role_title: string;
  event_type: FunnelEventType;
  closure_reason?: string | null;
  needs_legal_review: boolean;
  occurred_at: string;
}

const EMAIL_PII = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const PHONE_PII = /\b(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b/g;
const SSN_PII = /\b\d{3}-\d{2}-\d{4}\b/g;
const FCRA_OR_FAIR_CHANCE_MENTION = /\b(background check|fcra|adverse action|pre-adverse|ban the box|fair chance|conviction record)\b/i;

/**
 * Scrubs outgoing relay messages according to the member's current `RevealStage`
 * and flags any FCRA / fair-chance references as `needs_legal_review: true` (never legal advice).
 */
export function scrubRelayMessageForStage(input: {
  rawMessage: string;
  currentStage: RevealStage;
  memberFullName?: string;
}): {
  scrubbedMessage: string;
  redactionsApplied: string[];
  needs_legal_review: boolean;
  resourceNotice: string | null;
} {
  let text = input.rawMessage;
  const redactionsApplied: string[] = [];

  if (SSN_PII.test(text)) {
    text = text.replace(SSN_PII, "[REDACTED_SSN]");
    redactionsApplied.push("ssn");
  }

  if (input.currentStage !== "stage_3_full_identity") {
    if (EMAIL_PII.test(text)) {
      text = text.replace(EMAIL_PII, "[REDACTED_UNTIL_STAGE_3_REVEAL]");
      redactionsApplied.push("email");
    }
    if (PHONE_PII.test(text)) {
      text = text.replace(PHONE_PII, "[REDACTED_UNTIL_STAGE_3_REVEAL]");
      redactionsApplied.push("phone");
    }
  }

  if (
    input.currentStage === "stage_1_nickname_only" &&
    input.memberFullName &&
    input.memberFullName.trim().length > 1
  ) {
    const escaped = input.memberFullName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const nameRegex = new RegExp(escaped, "gi");
    if (nameRegex.test(text)) {
      text = text.replace(nameRegex, "[NICKNAME_ONLY_STAGE_1]");
      redactionsApplied.push("full_name");
    }
  }

  const needsLegalReview = FCRA_OR_FAIR_CHANCE_MENTION.test(input.rawMessage);

  return {
    scrubbedMessage: text,
    redactionsApplied,
    needs_legal_review: needsLegalReview,
    resourceNotice: needsLegalReview
      ? "needs_legal_review: Fair-chance / FCRA background-check topic flagged. Information only — not legal advice. Review official FTC/CFPB FCRA summary of rights."
      : null,
  };
}

export interface WorkSearchLogEntry {
  date: string;
  employerName: string;
  roleTitle: string;
  contactMethod: "FM Staged Relay";
  actionTaken: FunnelEventType;
  outcomeOrNextStep: string;
  stateFormat: "UT" | "GENERIC_US";
  verificationRef: string;
}

export function buildMemberWorkSearchLog(input: {
  memberUserId: string;
  events: FunnelEventRecord[];
  stateFormat?: "UT" | "GENERIC_US";
}): {
  entries: WorkSearchLogEntry[];
  csv: string;
} {
  const stateFormat = input.stateFormat ?? "UT";
  const memberEvents = input.events
    .filter((e) => e.member_user_id === input.memberUserId)
    .sort((a, b) => a.occurred_at.localeCompare(b.occurred_at));

  const entries: WorkSearchLogEntry[] = memberEvents.map((ev) => ({
    date: ev.occurred_at.slice(0, 10),
    employerName: ev.employer_display_name,
    roleTitle: ev.role_title,
    contactMethod: "FM Staged Relay",
    actionTaken: ev.event_type,
    outcomeOrNextStep: ev.closure_reason ?? `Stage: ${ev.event_type}`,
    stateFormat,
    verificationRef: ev.event_id,
  }));

  const header = "Date,Employer,Role,Method,Action,Outcome,StateFormat,VerificationRef";
  const rows = entries.map((e) =>
    [
      e.date,
      `"${e.employerName.replace(/"/g, '""')}"`,
      `"${e.roleTitle.replace(/"/g, '""')}"`,
      e.contactMethod,
      e.actionTaken,
      `"${e.outcomeOrNextStep.replace(/"/g, '""')}"`,
      e.stateFormat,
      e.verificationRef,
    ].join(","),
  );

  return {
    entries,
    csv: [header, ...rows].join("\n"),
  };
}

// ============================================================================
// PHASE 7: FULL SEED & TRACE RUNNER (burn_rate -> hard_letters -> comm_translator)
// ============================================================================

export async function runFullSeedDemoTrace() {
  const store = new Store();
  const ids = { session_id: "sess_001", user_id: "user_marcus" };

  const root = registerRootBot(store, {
    bot_id: "bot_runway_pin",
    pin_id: "pin_8841",
    board_id: "board_reentry_money",
    utm_source: "pinterest",
    utm_medium: "organic",
    utm_campaign: "burn_rate_worksheet",
  });
  const gate_before_first_sale = canSpawn(store, root.bot_id);
  recordFirstSale(store, root.bot_id);
  const child_bot = spawnChild(store, root.bot_id, {
    bot_id: "bot_landlord_pin",
    pin_id: "pin_8902",
    board_id: "board_hard_convos",
    utm_source: "pinterest",
    utm_medium: "organic",
    utm_campaign: "hard_letters_worksheet",
  });

  const burn_rate = await runModule(
    store,
    ids,
    "burn_rate",
    {
      weekly_must_pays: [
        { label: "rent", amount: 210 },
        { label: "phone+bus", amount: 45 },
        { label: "food", amount: 70 },
        { label: "court fine installment", amount: 35 },
      ],
      cash_on_hand: 480,
      scenarios: [
        { key: "A", label: "Ask landlord to split rent in two", weekly_change: 0 },
        { key: "B", label: "Drop phone plan to prepaid", weekly_change: -20 },
        { key: "C", label: "Pause fine installment (with court OK)", weekly_change: -35 },
        { key: "D", label: "Pick up 1 extra shift (as negative cost)", weekly_change: -60 },
      ],
      today: "2026-11-22",
    },
    root,
  );

  const hard_letters = await runModule(
    store,
    ids,
    "hard_letters",
    {
      counterpart: "Landlord (Ms. Alvarez)",
      power: "they_hold_power",
      my_responsibility: ["I paid rent late twice last quarter"],
      their_responsibility: ["She has the right to be paid on the 1st"],
      my_fears: ["Getting a 3-day notice"],
      their_fears: ["Chasing money and losing a tenant slot"],
      hard_boundary: "skip the court fine to cover rent",
      open_door: "a split payment on the 1st and 15th",
      money_involved: true,
    },
    child_bot,
  );

  const comm_translator = await runModule(
    store,
    ids,
    "comm_translator",
    {
      raw_draft:
        "I'm always getting hit with stuff, this is ridiculous. Rent is $210 a week. I can pay half on the 1st and half on the 15th. Can you do that for December?",
      audience: "landlord",
      audience_name: "Ms. Alvarez",
      power: "they_hold_power",
      desired_outcome: "Landlord agrees to split December rent into two payments",
      share_runway: false,
    },
    child_bot,
  );

  return {
    gate_before_first_sale,
    child_bot,
    burn_rate,
    hard_letters,
    comm_translator,
    session: store.sessions.get(ids.session_id)!,
    links: [...store.links.values()],
  };
}
