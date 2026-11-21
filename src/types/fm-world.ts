export type FMWorldRole =
  | "coach"
  | "member"
  | "mentor"
  | "support"
  | "employer"
  | "landlord"
  | "case_manager"
  | "probation"
  | "family"
  | "feedback_partner";

export type FMSafetyVisibility = "private" | "dev_only" | "internal" | "public";

export type FMDisclosureLevel = "low" | "medium" | "high";

export type FMSafetyProfile = {
  visibility: FMSafetyVisibility;
  disclosureLevel: FMDisclosureLevel;
  allowPersonalization: boolean;
  publicExposureAllowed: boolean;
  notes?: string;
};

export type FMSpecialInteraction =
  | "none"
  | "family_easter_egg"
  | "family_support"
  | "sparky_feedback_channel";

export type FMWorldCharacter = {
  id: string;
  name: string;
  displayName: string;
  role: FMWorldRole;
  shortLabel: string;
  bio: string;
  backstory: string;
  traits: string[];
  communicationStyle: string;
  trustLevelDefault: number;
  stabilityScoreDefault: number;
  safetyProfile: FMSafetyProfile;
  active: boolean;
  tags: string[];
  city?: string;
  state?: string;
  linkedTools?: string[];
  specialInteraction?: FMSpecialInteraction;
  relationshipToKirk?: string;
  behindTheScenesNote?: string;
};
