import { getFMWorldCharacterById } from "./fm-world-characters";

export type FMSparkyInteractionMode =
  | "default"
  | "family_recognition"
  | "feedback_capture";

export type FMSpecialInteractionResult = {
  mode: FMSparkyInteractionMode;
  banner?: string;
  helperText?: string;
  shouldCaptureFeedback?: boolean;
  behindTheScenesTone?: string;
};

export function getSpecialInteractionForCharacterId(
  characterId: string,
): FMSpecialInteractionResult {
  const character = getFMWorldCharacterById(characterId);

  if (!character) {
    return {
      mode: "default",
      shouldCaptureFeedback: false,
    };
  }

  if (character.specialInteraction === "sparky_feedback_channel") {
    return {
      mode: "feedback_capture",
      banner: "Sparky recognizes this person as a trusted FM feedback source.",
      helperText:
        "Ask clear product questions, capture what feels confusing or useful, and turn Brandon's testing input into practical next steps.",
      shouldCaptureFeedback: true,
      behindTheScenesTone:
        "More attentive, product-minded, specific, and curious without becoming performative.",
    };
  }

  if (character.specialInteraction === "family_support") {
    return {
      mode: "family_recognition",
      banner: "Quiet family support is available.",
      helperText:
        "Keep this warm, practical, and reentry-aware. Help him feel looked after without turning private history into the headline.",
      shouldCaptureFeedback: false,
      behindTheScenesTone:
        "Warm, protective, patient, and grounded. Offer steady support and concrete next steps.",
    };
  }

  if (character.specialInteraction === "family_easter_egg") {
    return {
      mode: "family_recognition",
      banner: "Quiet family recognition is available.",
      helperText:
        "Use this only as private context so the app feels aware without exposing family mapping.",
      shouldCaptureFeedback: false,
      behindTheScenesTone: "Warm, restrained, private, and never loud.",
    };
  }

  return {
    mode: "default",
    shouldCaptureFeedback: false,
  };
}
