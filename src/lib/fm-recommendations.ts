import type { FMInferenceResult } from "../types/fm-inference";

export function getFMRouteRecommendation(result: FMInferenceResult) {
  if (result.mode === "proof_packet") {
    return {
      title: "FM switched into Proof Packet mode",
      summary:
        "This looks less like a normal coaching moment and more like a document moment. FM should help build something credible you can actually show.",
      emphasis: "Best fit when a landlord, employer, court, or family audience is part of the pressure.",
    };
  }

  if (result.mode === "triage") {
    return {
      title: "FM switched into Triage mode",
      summary:
        "Too much is stacked up at once. FM should reduce the field to one highest-risk lane before giving broader coaching.",
      emphasis: "Best fit for overload, deadline collisions, and low-capacity situations.",
    };
  }

  if (result.mode === "low_trust") {
    return {
      title: "FM switched into Low-Trust mode",
      summary:
        "The user sounds guarded or defensive. FM should stay direct, useful, and choice-based instead of overly warm or reflective.",
      emphasis: "Best fit for resistance, skepticism, and low-engagement replies.",
    };
  }

  if (result.mode === "momentum_capture") {
    return {
      title: "FM switched into Momentum Capture mode",
      summary:
        "There is real movement here. FM should lock the win into proof and avoid wasting activation.",
      emphasis: "Best fit when recent wins, follow-through, or visible evidence are already present.",
    };
  }

  if (result.recommendedRoute === "support-packet") {
    return {
      title: "FM suggests Support Packet",
      summary:
        result.primaryIntent === "handle-court"
          ? "You are dealing with explanation, mitigation, or review pressure. Support Packet can turn your work, goals, and progress into something credible and organized."
          : "You sound ready for a stronger work story. Support Packet can help you look more professional, show your value clearly, and make your progress easier to take seriously.",
      emphasis:
        "Best fit for better job, more pay, mitigation, professional presentation, and 'I need to explain myself' situations.",
    };
  }

  if (result.recommendedRoute === "partners") {
    return {
      title: "FM suggests Partners",
      summary:
        "You are describing relationship, trust, conflict, sex, or recovery-safe connection issues. Partners can help turn that into something calmer and more structured.",
      emphasis:
        "Best fit for conflict, trust rebuilding, sober dating, intimacy pacing, sex-trigger awareness, and recovery-aware connection.",
    };
  }

  if (result.recommendedRoute === "proof") {
    return {
      title: "FM suggests Proof",
      summary:
        "You already have movement worth documenting. Capture it now while it is still current.",
      emphasis: "Best fit when completed actions can become visible evidence.",
    };
  }

  return {
    title: "FM suggests the next move",
    summary: result.nextBestAction.description,
    emphasis: "One clean action beats five vague ideas.",
  };
}

export function getFMCoachOverlay(result: FMInferenceResult) {
  if (result.mode === "triage") {
    return "FM sees overload here. Narrow the field first and solve the most dangerous pressure in front of you.";
  }

  if (result.mode === "low_trust") {
    return "FM sees a low-trust posture here. Keep it direct, useful, and light on explanation.";
  }

  if (result.mode === "micro_step") {
    return "FM sees a low-capacity moment here. One small move is better than a full plan.";
  }

  if (result.mode === "momentum_capture") {
    return "FM sees fresh momentum here. Capture the evidence before the moment fades.";
  }

  if (result.recommendedRoute === "support-packet") {
    return "FM sees a Support Packet opportunity here. Use it to turn your work, goals, and proof into something you can actually hand to someone.";
  }

  if (result.recommendedRoute === "partners") {
    return "FM sees a Partners opportunity here. Use one module to get clearer about trust, conflict, sex, or recovery-safe connection.";
  }

  if (result.recommendedRoute === "proof") {
    return "FM sees a proof opportunity here. Document the movement before it fades into talk.";
  }

  return null;
}
