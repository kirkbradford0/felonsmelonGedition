export type PartnerRelationshipStatus =
  | "together-stable"
  | "together-strained"
  | "rebuilding-trust"
  | "separated-contact"
  | "single";

export type LoveLanguage =
  | "words"
  | "time"
  | "gifts"
  | "acts"
  | "touch";

export type ConflictStyle =
  | "pursuer"
  | "withdrawer"
  | "fixer"
  | "exploder"
  | "minimizer"
  | "shutdown";

export type RecoveryRelationshipTrack = "relationship" | "single";

export interface PartnerShareCard {
  title: string;
  myResult: string;
  whatHelpsMe: string;
  whatHurtsSafety: string;
  whatIWantYouToKnow: string;
  whatImWorkingOn: string;
  updatedAt: string;
}

export interface LoveLanguagesModule {
  answers: LoveLanguage[];
  topOne: LoveLanguage | "";
  topTwo: LoveLanguage | "";
  showCare: string;
  receiveCare: string;
  mismatchNotes: string;
  shareCard: PartnerShareCard | null;
  completed: boolean;
}

export interface ConflictStylesModule {
  defaultStyle: ConflictStyle | "";
  triggers: string;
  escalatesConflict: string;
  helpsCalmDown: string;
  repairLooksLike: string;
  shareCard: PartnerShareCard | null;
  completed: boolean;
}

export interface RecoveryRelationshipsModule {
  track: RecoveryRelationshipTrack;
  whereIAmRightNow: string;
  riskySituations: string;
  healthyConnection: string;
  protectiveBoundaries: string;
  whatIWantRightNow: string;
  shareCard: PartnerShareCard | null;
  completed: boolean;
}

export interface PartnersData {
  relationshipStatus: PartnerRelationshipStatus;
  userName: string;
  partnerName: string;
  sharedModeEnabled: boolean;
  allowSingleTrack: boolean;
  updatedAt: string;
  loveLanguages: LoveLanguagesModule;
  conflictStyles: ConflictStylesModule;
  recoveryRelationships: RecoveryRelationshipsModule;
}
