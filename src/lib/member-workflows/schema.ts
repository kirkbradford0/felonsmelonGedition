// Pure validation and normalization for the SPINGO member workflows.
// No I/O, no environment access: safe to import from server routes, client
// components, and node --test files alike.

import type {
  CommunicationPreferencesInput,
  ConsentEventType,
  EmploymentInterestInput,
  MemberAvailability,
  MemberPath,
  MemberProfileInput,
  NarrativeActionInput,
  NarrativeDraftData,
  NarrativeSaveInput,
  PreferredContactMethod,
  TransportationMode,
} from "../../types/member-workflows";

export const SPINGO_STATEMENT_VERSION = "2026-10-20";

export const HONEST_EMPLOYMENT_NOTICE =
  "Felons Melon is developing its employment network. Joining does not guarantee an interview, job offer, or placement.";

export const NARRATIVE_PRIVACY_NOTICE =
  "Your narrative is private by default. Nothing is shared with an employer, agency, or anyone else unless you turn sharing on yourself.";

export const NARRATIVE_LIMITS_NOTICE =
  "A narrative is your own account. Felons Melon cannot promise that it will change a legal proceeding or an employment decision.";

export const MEMBER_PATHS: readonly MemberPath[] = [
  "job",
  "narrative",
  "both",
  "undecided",
];

export const MEMBER_PATH_LABELS: Record<MemberPath, string> = {
  job: "I Need a Job",
  narrative: "I Need a Narrative",
  both: "I Need Both",
  undecided: "Not decided yet",
};

export const MEMBER_PATH_SUMMARIES: Record<MemberPath, string> = {
  job: "Register employment interest: skills, work interests, availability, and how to reach you.",
  narrative: "Start, save, and return to a private narrative draft, then generate a readable version.",
  both: "One account, both workflows. Start with either one and switch whenever you want.",
  undecided: "Pick one now; you can switch later without making a second account.",
};

export const PREFERRED_CONTACT_METHODS: readonly PreferredContactMethod[] = [
  "email",
  "sms",
  "phone",
  "none",
];

export const PREFERRED_CONTACT_LABELS: Record<PreferredContactMethod, string> = {
  email: "Email",
  sms: "Text message",
  phone: "Phone call",
  none: "Do not contact me yet",
};

export const TRANSPORTATION_MODES: readonly TransportationMode[] = [
  "own_vehicle",
  "public_transit",
  "rideshare",
  "bicycle",
  "walk",
  "none",
  "other",
];

export const TRANSPORTATION_LABELS: Record<TransportationMode, string> = {
  own_vehicle: "I have my own vehicle",
  public_transit: "Public transit",
  rideshare: "Rideshare / someone can drive me",
  bicycle: "Bicycle",
  walk: "I can walk to work",
  none: "No reliable transportation right now",
  other: "Something else",
};

export const NARRATIVE_TYPES = [
  "general",
  "employment",
  "housing",
  "court_probation",
  "family",
  "partner",
  "self_reflection",
] as const;

export const NARRATIVE_TONE_PRESETS = [
  "professional-concise",
  "human-heartfelt",
  "firm-accountable",
  "housing-safe",
  "employer-safe",
  "legal-formal",
  "plainspoken",
] as const;

export const CONSENT_EVENT_TYPES: readonly ConsentEventType[] = [
  "active_use",
  "data_use",
  "employment_contact",
  "marketing_email",
  "narrative_sharing",
  "terms",
  "privacy",
];

export const AVAILABILITY_DAYS = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
] as const;

export const AVAILABILITY_TIMES = [
  "mornings",
  "afternoons",
  "evenings",
  "overnights",
  "weekends",
] as const;

const LIMITS = {
  listItems: 30,
  listItemLength: 120,
  shortText: 200,
  mediumText: 600,
  longText: 5000,
  proofItems: 12,
  title: 140,
} as const;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type ValidationResult<T> =
  | { ok: true; value: T; warnings: string[] }
  | { ok: false; errors: string[] };

function normalizeWhitespace(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

export function normalizeText(value: unknown, maxLength: number) {
  if (typeof value !== "string") {
    return "";
  }

  return normalizeWhitespace(value).slice(0, maxLength);
}

export function normalizeMultilineText(value: unknown, maxLength: number) {
  if (typeof value !== "string") {
    return "";
  }

  return value
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, maxLength);
}

export function normalizeStringList(
  value: unknown,
  options?: { maxItems?: number; maxItemLength?: number },
) {
  const maxItems = options?.maxItems ?? LIMITS.listItems;
  const maxItemLength = options?.maxItemLength ?? LIMITS.listItemLength;
  const raw = Array.isArray(value)
    ? value
    : typeof value === "string"
      ? value.split(",")
      : [];

  const seen = new Set<string>();
  const result: string[] = [];

  for (const item of raw) {
    if (typeof item !== "string") {
      continue;
    }

    const normalized = normalizeWhitespace(item).slice(0, maxItemLength);

    if (!normalized) {
      continue;
    }

    const key = normalized.toLowerCase();

    if (seen.has(key)) {
      continue;
    }

    seen.add(key);
    result.push(normalized);

    if (result.length >= maxItems) {
      break;
    }
  }

  return result;
}

export function isValidEmail(value: string) {
  return EMAIL_PATTERN.test(value);
}

export function normalizePhone(value: unknown) {
  if (typeof value !== "string") {
    return "";
  }

  const trimmed = value.trim();

  if (!/^[+()\-.\s\d]{7,32}$/.test(trimmed)) {
    return "";
  }

  return trimmed.replace(/\s+/g, " ").slice(0, 32);
}

export function normalizeAvailability(value: unknown): MemberAvailability {
  const record = (value && typeof value === "object" ? value : {}) as Record<
    string,
    unknown
  >;

  const days = normalizeStringList(record.days, { maxItems: 7, maxItemLength: 12 })
    .map((day) => day.toLowerCase())
    .filter((day) => (AVAILABILITY_DAYS as readonly string[]).includes(day));

  const times = normalizeStringList(record.times, { maxItems: 5, maxItemLength: 12 })
    .map((time) => time.toLowerCase())
    .filter((time) => (AVAILABILITY_TIMES as readonly string[]).includes(time));

  return {
    days: Array.from(new Set(days)),
    times: Array.from(new Set(times)),
    notes: normalizeText(record.notes, LIMITS.shortText),
    startDate: normalizeText(record.startDate, 40),
  };
}

function normalizeEnum<T extends string>(
  value: unknown,
  allowed: readonly T[],
  fallback: T,
): T {
  return typeof value === "string" && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : fallback;
}

function normalizeNullableEnum<T extends string>(
  value: unknown,
  allowed: readonly T[],
): T | null {
  return typeof value === "string" && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : null;
}

export function normalizeMemberPath(value: unknown): MemberPath {
  return normalizeEnum(value, MEMBER_PATHS, "undecided");
}

export function validateMemberProfile(input: unknown): ValidationResult<MemberProfileInput> {
  const body = (input && typeof input === "object" ? input : {}) as Record<
    string,
    unknown
  >;
  const errors: string[] = [];
  const warnings: string[] = [];

  const path = normalizeMemberPath(body.path);
  const preferredName = normalizeText(body.preferredName, 80);
  const preferredContactMethod = normalizeEnum(
    body.preferredContactMethod,
    PREFERRED_CONTACT_METHODS,
    "email",
  );
  const contactEmail = normalizeText(body.contactEmail, 200).toLowerCase();
  const contactPhone = normalizePhone(body.contactPhone);
  const city = normalizeText(body.city, 120);
  const state = normalizeText(body.state, 80);
  const serviceArea = normalizeText(body.serviceArea, 160);
  const skills = normalizeStringList(body.skills);
  const workInterests = normalizeStringList(body.workInterests);
  const availability = normalizeAvailability(body.availability);
  const transportation = normalizeNullableEnum(
    body.transportation,
    TRANSPORTATION_MODES,
  );
  const transportationNotes = normalizeText(body.transportationNotes, LIMITS.shortText);
  const employmentNarrative = normalizeMultilineText(
    body.employmentNarrative,
    LIMITS.longText,
  );

  if (path === "undecided") {
    errors.push("Choose a starting path: a job, a narrative, or both.");
  }

  if (!preferredName) {
    errors.push("Preferred name is required.");
  }

  if (contactEmail && !isValidEmail(contactEmail)) {
    errors.push("Contact email does not look valid.");
  }

  if (preferredContactMethod !== "none" && !contactEmail && !contactPhone) {
    warnings.push(
      "Add an email or phone number, or the team has no way to reach you about interest you register.",
    );
  }

  const jobFieldsRequired = path === "job" || path === "both";

  if (jobFieldsRequired) {
    if (!city && !state && !serviceArea) {
      errors.push("Add a city, state, or service area for employment interest.");
    }

    if (!skills.length && !workInterests.length) {
      errors.push("Add at least one skill or work interest for employment interest.");
    }
  }

  if (errors.length) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    warnings,
    value: {
      path,
      preferredName,
      preferredContactMethod,
      contactEmail,
      contactPhone,
      city,
      state,
      serviceArea,
      skills,
      workInterests,
      availability,
      transportation,
      transportationNotes,
      employmentNarrative,
    },
  };
}

export function isMemberProfileComplete(profile: MemberProfileInput) {
  if (profile.path === "undecided" || !profile.preferredName) {
    return false;
  }

  if (profile.path === "narrative") {
    return true;
  }

  return (
    (profile.skills.length > 0 || profile.workInterests.length > 0) &&
    Boolean(profile.city || profile.state || profile.serviceArea)
  );
}

export function validateEmploymentInterest(
  input: unknown,
): ValidationResult<EmploymentInterestInput> {
  const body = (input && typeof input === "object" ? input : {}) as Record<
    string,
    unknown
  >;
  const errors: string[] = [];

  const desiredRoles = normalizeStringList(body.desiredRoles);
  const skills = normalizeStringList(body.skills);
  const workInterests = normalizeStringList(body.workInterests);
  const availability = normalizeAvailability(body.availability);
  const transportation = normalizeNullableEnum(
    body.transportation,
    TRANSPORTATION_MODES,
  );
  const location = normalizeText(body.location, 160);
  const preferredContactMethod = normalizeEnum(
    body.preferredContactMethod,
    PREFERRED_CONTACT_METHODS,
    "email",
  );
  const note = normalizeMultilineText(body.note, LIMITS.mediumText);
  const submit = body.submit === true;

  if (!desiredRoles.length && !skills.length && !workInterests.length) {
    errors.push("Add at least one desired role, skill, or work interest.");
  }

  if (!location) {
    errors.push("Add a city, state, or service area for this interest.");
  }

  if (errors.length) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    warnings: submit
      ? [
          "Submitting registers interest only. " + HONEST_EMPLOYMENT_NOTICE,
        ]
      : [],
    value: {
      desiredRoles,
      skills,
      workInterests,
      availability,
      transportation,
      location,
      preferredContactMethod,
      note,
      submit,
    },
  };
}

const NARRATIVE_DRAFT_DEFAULTS: NarrativeDraftData = {
  incidentSummary: "",
  offenseTimeframe: "",
  ageThen: "",
  ageNow: "",
  lifeContextThen: "",
  accountabilityStatement: "",
  lessonsLearned: "",
  turningPoint: "",
  whatChanged: "",
  currentStability: "",
  supportSystem: "",
  proofItems: [],
  futureCommitment: "",
  preferredTone: "professional-concise",
  audienceNotes: "",
  exportNotes: "",
  inwardReflection: "",
};

const NARRATIVE_LONG_FIELDS: Array<keyof NarrativeDraftData> = [
  "incidentSummary",
  "offenseTimeframe",
  "lifeContextThen",
  "accountabilityStatement",
  "lessonsLearned",
  "turningPoint",
  "whatChanged",
  "currentStability",
  "supportSystem",
  "futureCommitment",
  "audienceNotes",
  "exportNotes",
  "inwardReflection",
];

export function getDefaultNarrativeDraftData(): NarrativeDraftData {
  return { ...NARRATIVE_DRAFT_DEFAULTS, proofItems: [] };
}

/**
 * Accepts a partial or untrusted draft and returns a bounded, whitelisted
 * NarrativeDraftData. Unknown keys are dropped; long fields are capped.
 */
export function normalizeNarrativeDraftData(input: unknown): NarrativeDraftData {
  const body = (input && typeof input === "object" ? input : {}) as Record<
    string,
    unknown
  >;
  const result = getDefaultNarrativeDraftData();

  for (const field of NARRATIVE_LONG_FIELDS) {
    result[field] = normalizeMultilineText(body[field], LIMITS.longText) as never;
  }

  result.ageThen = normalizeText(body.ageThen, LIMITS.shortText);
  result.ageNow = normalizeText(body.ageNow, LIMITS.shortText);
  result.proofItems = normalizeStringList(body.proofItems, {
    maxItems: LIMITS.proofItems,
    maxItemLength: LIMITS.shortText,
  });
  result.preferredTone =
    typeof body.preferredTone === "string" &&
    (NARRATIVE_TONE_PRESETS as readonly string[]).includes(body.preferredTone)
      ? body.preferredTone
      : "professional-concise";

  return result;
}

export function validateNarrativeSave(
  input: unknown,
): ValidationResult<NarrativeSaveInput> {
  const body = (input && typeof input === "object" ? input : {}) as Record<
    string,
    unknown
  >;

  if (!body.draftData || typeof body.draftData !== "object") {
    return { ok: false, errors: ["draftData is required."] };
  }

  const draftData = normalizeNarrativeDraftData(body.draftData);
  const title = normalizeText(body.title, LIMITS.title) || "Untitled narrative";
  const narrativeType =
    typeof body.narrativeType === "string" &&
    (NARRATIVE_TYPES as readonly string[]).includes(body.narrativeType)
      ? body.narrativeType
      : "general";
  const reason =
    body.reason === "manual" || body.reason === "generate"
      ? body.reason
      : "autosave";

  return {
    ok: true,
    warnings: [],
    value: { draftData, title, narrativeType, reason },
  };
}

export function validateNarrativeAction(
  input: unknown,
): ValidationResult<NarrativeActionInput> {
  const body = (input && typeof input === "object" ? input : {}) as Record<
    string,
    unknown
  >;
  const action = body.action;

  if (
    action !== "complete" &&
    action !== "reopen" &&
    action !== "share" &&
    action !== "unshare"
  ) {
    return { ok: false, errors: ["Unknown narrative action."] };
  }

  const generatedText = normalizeMultilineText(body.generatedText, LIMITS.longText * 4);

  if (action === "complete" && !generatedText) {
    return {
      ok: false,
      errors: ["Generate the readable version before marking the narrative complete."],
    };
  }

  return {
    ok: true,
    warnings: [],
    value: {
      action,
      generatedText: generatedText || undefined,
      title: normalizeText(body.title, LIMITS.title) || undefined,
    },
  };
}

export function validateCommunicationPreferences(
  input: unknown,
): ValidationResult<CommunicationPreferencesInput> {
  const body = (input && typeof input === "object" ? input : {}) as Record<
    string,
    unknown
  >;

  const value: CommunicationPreferencesInput = {
    emailOptIn: body.emailOptIn === true,
    employmentUpdates: body.employmentUpdates === true,
    narrativeUpdates: body.narrativeUpdates === true,
    campaignOptIn: body.campaignOptIn === true,
    unsubscribe: body.unsubscribe === true,
  };

  if (value.unsubscribe) {
    value.emailOptIn = false;
    value.campaignOptIn = false;
  }

  return { ok: true, warnings: [], value };
}

export function isConsentEventType(value: unknown): value is ConsentEventType {
  return (
    typeof value === "string" &&
    (CONSENT_EVENT_TYPES as readonly string[]).includes(value)
  );
}

export function isNarrativeType(value: unknown): boolean {
  return typeof value === "string" && (NARRATIVE_TYPES as readonly string[]).includes(value);
}

export const SPINGO_SCHEMA_LIMITS = LIMITS;
