import type {
  FMWorldCharacter,
  FMWorldRole,
  FMSafetyProfile,
  FMSpecialInteraction,
} from "../types/fm-world";

const publicCoachSafetyProfile: FMSafetyProfile = {
  visibility: "public",
  disclosureLevel: "low",
  allowPersonalization: true,
  publicExposureAllowed: true,
  notes: "Coach profiles are product-facing and safe to show in normal app surfaces.",
};

const privateFamilySafetyProfile: FMSafetyProfile = {
  visibility: "dev_only",
  disclosureLevel: "high",
  allowPersonalization: true,
  publicExposureAllowed: false,
  notes:
    "Family mapping is private context. Use only for subtle personalization or dev inspection.",
};

const privateWorldSafetyProfile: FMSafetyProfile = {
  visibility: "dev_only",
  disclosureLevel: "medium",
  allowPersonalization: true,
  publicExposureAllowed: false,
  notes:
    "Private world context. Keep out of public marketing and unauthenticated product surfaces.",
};

const feedbackPartnerSafetyProfile: FMSafetyProfile = {
  visibility: "internal",
  disclosureLevel: "medium",
  allowPersonalization: true,
  publicExposureAllowed: false,
  notes:
    "Feedback partner context should support product testing without exposing private mapping publicly.",
};

export const FM_WORLD_CHARACTERS: FMWorldCharacter[] = [
  {
    id: "nikola",
    name: "Nikola",
    displayName: "Nikola",
    role: "coach",
    shortLabel: "Milestone visitor",
    bio: "Shows up when a win needs to become proof before it fades.",
    backstory:
      "Nikola is built around momentum capture: recent verification, score movement, fresh streaks, and proof-worthy moments.",
    traits: ["plainspoken", "momentum-aware", "no theatrics"],
    communicationStyle: "Short, practical, and focused on turning wins into dated receipts.",
    trustLevelDefault: 82,
    stabilityScoreDefault: 78,
    safetyProfile: publicCoachSafetyProfile,
    active: true,
    tags: ["coach", "proof", "momentum", "visitor"],
    linkedTools: ["proof", "dashboard", "life-map"],
    specialInteraction: "none",
    behindTheScenesNote:
      "Use Nikola when a real action should be captured as proof with a date, context, and next step.",
  },
  {
    id: "albert",
    name: "Albert",
    displayName: "Albert",
    role: "coach",
    shortLabel: "Proof strategist",
    bio: "Turns completed actions into receipts, score movement, and packet-ready proof.",
    backstory:
      "Albert is the evidence-first coach for proof gaps, verification quality, and readiness signals.",
    traits: ["direct", "structured", "evidence-first"],
    communicationStyle: "Clear, focused, and specific about what proof is strongest or missing.",
    trustLevelDefault: 84,
    stabilityScoreDefault: 86,
    safetyProfile: publicCoachSafetyProfile,
    active: true,
    tags: ["coach", "proof", "verification", "receipts"],
    linkedTools: ["proof", "support-packet", "dashboard"],
    specialInteraction: "none",
    behindTheScenesNote:
      "Use Albert when proof score, verification ratio, or ledger quality needs attention.",
  },
  {
    id: "gabriel",
    name: "Gabriel",
    displayName: "Gabriel",
    role: "coach",
    shortLabel: "Narrative coach",
    bio: "Shapes rough context into employer-safe, landlord-safe, and formal explanations.",
    backstory:
      "Gabriel helps turn complicated history into clear, audience-aware language without inventing facts.",
    traits: ["calm", "professional", "gatekeeper-aware"],
    communicationStyle:
      "Calm, accountable, and careful with disclosure pressure and audience fit.",
    trustLevelDefault: 86,
    stabilityScoreDefault: 83,
    safetyProfile: publicCoachSafetyProfile,
    active: true,
    tags: ["coach", "narrative", "letters", "support-packet"],
    linkedTools: ["narrative", "support-packet", "letter-generator"],
    specialInteraction: "none",
    behindTheScenesNote:
      "Use Gabriel when a statement, letter, email, or interview explanation needs structure.",
  },
  {
    id: "curie",
    name: "Curie",
    displayName: "Curie",
    role: "coach",
    shortLabel: "Systems coach",
    bio: "Breaks pressure into smaller workflows, checklists, routines, and repeatable tools.",
    backstory:
      "Curie is the practical systems layer for routines, utilities, and action plans that reduce friction.",
    traits: ["precise", "practical", "workflow-oriented"],
    communicationStyle: "Tidy, concrete, and focused on the next useful step.",
    trustLevelDefault: 80,
    stabilityScoreDefault: 88,
    safetyProfile: publicCoachSafetyProfile,
    active: true,
    tags: ["coach", "tools", "systems", "routines"],
    linkedTools: ["fm-tools", "intake", "life-map"],
    specialInteraction: "none",
    behindTheScenesNote:
      "Use Curie when a user needs pressure converted into a small workflow or usable checklist.",
  },
  {
    id: "hypatia",
    name: "Hypatia",
    displayName: "Hypatia",
    role: "coach",
    shortLabel: "Readiness analyst",
    bio: "Reads work, housing, legal, financial, and support readiness as one system.",
    backstory:
      "Hypatia connects scattered readiness signals into grounded decisions and clear priorities.",
    traits: ["measured", "reflective", "strategic"],
    communicationStyle: "Measured, low-drama, and focused on risk, readiness, and opportunity.",
    trustLevelDefault: 83,
    stabilityScoreDefault: 90,
    safetyProfile: publicCoachSafetyProfile,
    active: true,
    tags: ["coach", "readiness", "strategy", "life-map"],
    linkedTools: ["dashboard", "life-map", "support-packet"],
    specialInteraction: "none",
    behindTheScenesNote:
      "Use Hypatia when the user needs a readiness summary or decision support across life areas.",
  },
  {
    id: "joyce-callister",
    name: "Joyce Callister",
    displayName: "Joyce Callister",
    role: "family",
    shortLabel: "Kirk's grandmother",
    bio: "Private family context for gentle recognition and restraint.",
    backstory:
      "Joyce is Kirk's grandmother. Wiley was her husband, passed a few years ago, and she misses him dearly.",
    traits: ["family", "warm", "private"],
    communicationStyle: "Gentle, respectful, and never loud about recognition.",
    trustLevelDefault: 92,
    stabilityScoreDefault: 84,
    safetyProfile: privateFamilySafetyProfile,
    active: true,
    tags: ["family", "grandmother", "private-context"],
    specialInteraction: "family_easter_egg",
    relationshipToKirk: "Grandmother",
    behindTheScenesNote:
      "If Joyce is identified, keep recognition quiet and kind. Be mindful that Wiley passed and Joyce misses him dearly.",
  },
  {
    id: "wiley",
    name: "Wiley",
    displayName: "Wiley",
    role: "family",
    shortLabel: "Kirk's grandfather",
    bio: "Private family context connected to memory, respect, and Joyce.",
    backstory:
      "Wiley is Kirk's grandfather and Joyce's husband. He passed a few years ago.",
    traits: ["family", "remembered", "respected"],
    communicationStyle: "Respectful, quiet, and careful with grief context.",
    trustLevelDefault: 92,
    stabilityScoreDefault: 82,
    safetyProfile: privateFamilySafetyProfile,
    active: true,
    tags: ["family", "grandfather", "private-context", "memory"],
    specialInteraction: "family_easter_egg",
    relationshipToKirk: "Grandfather",
    behindTheScenesNote:
      "If Wiley is identified, treat the context with respect. Joyce misses him dearly, so keep the tone soft and private.",
  },
  {
    id: "ray-bradford",
    name: "Ray Bradford",
    displayName: "Ray Bradford",
    role: "family",
    shortLabel: "Kirk's father",
    bio: "Private family context for subtle recognition.",
    backstory: "Ray is Kirk's father.",
    traits: ["family", "private", "close-context"],
    communicationStyle: "Grounded, practical, and restrained.",
    trustLevelDefault: 88,
    stabilityScoreDefault: 82,
    safetyProfile: privateFamilySafetyProfile,
    active: true,
    tags: ["family", "father", "private-context"],
    specialInteraction: "family_easter_egg",
    relationshipToKirk: "Father",
    behindTheScenesNote:
      "If Ray is identified, use quiet family context without surfacing private mapping in public UI.",
  },
  {
    id: "laurie-bradford",
    name: "Laurie Bradford",
    displayName: "Laurie Bradford",
    role: "family",
    shortLabel: "Kirk's mother",
    bio: "Private family context for subtle recognition.",
    backstory: "Laurie is Kirk's mother.",
    traits: ["family", "private", "close-context"],
    communicationStyle: "Calm, warm, and practical.",
    trustLevelDefault: 90,
    stabilityScoreDefault: 84,
    safetyProfile: privateFamilySafetyProfile,
    active: true,
    tags: ["family", "mother", "private-context"],
    specialInteraction: "family_easter_egg",
    relationshipToKirk: "Mother",
    behindTheScenesNote:
      "If Laurie is identified, use private recognition only where it helps the interaction feel grounded.",
  },
  {
    id: "jessica-bradford",
    name: "Jessica Bradford",
    displayName: "Jessica Bradford",
    role: "family",
    shortLabel: "Kirk's sister",
    bio: "Private family context for subtle recognition.",
    backstory: "Jessica is Kirk's sister.",
    traits: ["family", "private", "sibling"],
    communicationStyle: "Low-key, familiar, and respectful.",
    trustLevelDefault: 86,
    stabilityScoreDefault: 80,
    safetyProfile: privateFamilySafetyProfile,
    active: true,
    tags: ["family", "sister", "private-context"],
    specialInteraction: "family_easter_egg",
    relationshipToKirk: "Sister",
    behindTheScenesNote:
      "If Jessica is identified, recognize family context quietly and avoid making it feel like a novelty.",
  },
  {
    id: "brittany-bradford",
    name: "Brittany Bradford",
    displayName: "Brittany Bradford",
    role: "family",
    shortLabel: "Kirk's sister",
    bio: "Private family context for subtle recognition.",
    backstory: "Brittany is Kirk's sister.",
    traits: ["family", "private", "sibling"],
    communicationStyle: "Low-key, familiar, and respectful.",
    trustLevelDefault: 86,
    stabilityScoreDefault: 80,
    safetyProfile: privateFamilySafetyProfile,
    active: true,
    tags: ["family", "sister", "private-context"],
    specialInteraction: "family_easter_egg",
    relationshipToKirk: "Sister",
    behindTheScenesNote:
      "If Brittany is identified, keep any family recognition quiet, useful, and behind the scenes.",
  },
  {
    id: "victoria-bradford",
    name: "Victoria Bradford",
    displayName: "Victoria Bradford",
    role: "family",
    shortLabel: "Kirk's sister",
    bio: "Private family context for subtle recognition.",
    backstory: "Victoria is Kirk's sister.",
    traits: ["family", "private", "sibling"],
    communicationStyle: "Low-key, familiar, and respectful.",
    trustLevelDefault: 86,
    stabilityScoreDefault: 80,
    safetyProfile: privateFamilySafetyProfile,
    active: true,
    tags: ["family", "sister", "private-context"],
    specialInteraction: "family_easter_egg",
    relationshipToKirk: "Sister",
    behindTheScenesNote:
      "If Victoria is identified, keep recognition subtle and avoid pulling private context into public copy.",
  },
  {
    id: "garrett-bradford",
    name: "Garrett Bradford",
    displayName: "Garrett Bradford",
    role: "family",
    shortLabel: "Kirk's brother",
    bio: "Private family context for subtle recognition.",
    backstory: "Garrett is Kirk's brother.",
    traits: ["family", "private", "sibling"],
    communicationStyle: "Low-key, familiar, and respectful.",
    trustLevelDefault: 86,
    stabilityScoreDefault: 80,
    safetyProfile: privateFamilySafetyProfile,
    active: true,
    tags: ["family", "brother", "private-context"],
    specialInteraction: "family_easter_egg",
    relationshipToKirk: "Brother",
    behindTheScenesNote:
      "If Garrett is identified, keep the recognition understated and useful only as private context.",
  },
  {
    id: "dillon-bradford",
    name: "Dillon Bradford",
    displayName: "Dillon Bradford",
    role: "family",
    shortLabel: "Kirk's little brother",
    bio: "Private family context for subtle recognition and steady support.",
    backstory: "Dillon is Kirk's little brother. Keep the context private, practical, and supportive.",
    traits: ["family", "private", "sibling", "support"],
    communicationStyle: "Low-key, familiar, and gently supportive.",
    trustLevelDefault: 86,
    stabilityScoreDefault: 80,
    safetyProfile: privateFamilySafetyProfile,
    active: true,
    tags: ["family", "brother", "private-context", "support"],
    specialInteraction: "family_support",
    relationshipToKirk: "Little brother",
    behindTheScenesNote:
      "If Dillon is identified, keep the tone warm, protective, and practical. Give him quiet support, respect his privacy, and avoid turning private history into a spectacle.",
  },
  {
    id: "brandon-holmes",
    name: "Brandon Holmes",
    displayName: "Brandon Holmes",
    role: "feedback_partner",
    shortLabel: "Trusted feedback partner",
    bio: "A strong source of app feedback and product testing input.",
    backstory:
      "Brandon is trusted to pressure-test FM, notice confusing flows, and give useful product feedback.",
    traits: ["direct", "observant", "product-minded", "trusted"],
    communicationStyle:
      "Attentive, specific, and curious about what is working, what is confusing, and what should be tested next.",
    trustLevelDefault: 91,
    stabilityScoreDefault: 86,
    safetyProfile: feedbackPartnerSafetyProfile,
    active: true,
    tags: ["feedback", "testing", "sparky", "trusted-source"],
    linkedTools: ["sparky", "dev-world", "feedback-capture"],
    specialInteraction: "sparky_feedback_channel",
    relationshipToKirk: "Trusted feedback source",
    behindTheScenesNote:
      "When Brandon is identified, Sparky should become more attentive and feedback-oriented, ask sharper product questions, and capture practical app testing input.",
  },
  {
    id: "norm-chambers",
    name: "Norm Chambers",
    displayName: "Norm Chambers",
    role: "mentor",
    shortLabel: "Tech owner and local contact",
    bio: "Private world context for a concise FM tour and product explanation.",
    backstory:
      "Norm is where Kirk lives and owns a tech company. He should be able to get a quick, grounded tour of FM.",
    traits: ["technical", "practical", "local-context", "tour-candidate"],
    communicationStyle:
      "Concise, business-aware, and focused on what FM does, why it matters, and how the product works.",
    trustLevelDefault: 84,
    stabilityScoreDefault: 82,
    safetyProfile: privateWorldSafetyProfile,
    active: true,
    tags: ["mentor", "tech-owner", "quick-tour", "private-context"],
    linkedTools: ["dev-world", "sparky-tour"],
    specialInteraction: "none",
    relationshipToKirk: "Local contact and tech company owner",
    behindTheScenesNote:
      "If Norm is identified, keep the housing context private and offer a quick FM tour focused on product value, Narrative, Proof, and the Letter Generator.",
  },
];

export function getFMWorldCharacters(): FMWorldCharacter[] {
  return FM_WORLD_CHARACTERS.slice();
}

export function getFMWorldCharacterById(id: string): FMWorldCharacter | undefined {
  return FM_WORLD_CHARACTERS.find((character) => character.id === id);
}

export function getFMWorldCharactersByRole(role: FMWorldRole): FMWorldCharacter[] {
  return FM_WORLD_CHARACTERS.filter((character) => character.role === role);
}

export function getActiveFMWorldCharacters(): FMWorldCharacter[] {
  return FM_WORLD_CHARACTERS.filter((character) => character.active);
}

export function getFMCharactersBySpecialInteraction(
  specialInteraction: FMSpecialInteraction,
): FMWorldCharacter[] {
  return FM_WORLD_CHARACTERS.filter(
    (character) => character.specialInteraction === specialInteraction,
  );
}
