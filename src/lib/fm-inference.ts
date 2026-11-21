export type FMDomain =
  | "work"
  | "housing"
  | "legal"
  | "money"
  | "recovery"
  | "relationships"
  | "health"
  | "general";

export type FMMode =
  | "triage"
  | "proof_packet"
  | "low_trust"
  | "micro_step"
  | "momentum_capture"
  | "standard_coaching";

export type FMSocialState = {
  defensiveness: number;
  overwhelm: number;
  shame: number;
  urgency: number;
  trust: number;
  proof_need: number;
  activation: number;
  engagement: number;
};

export type FMInference = {
  domain_primary: FMDomain;
  domain_secondary: FMDomain[];
  social_state: FMSocialState;
  mode: FMMode;
  confidence: number;
  reasons: string[];
  matched_signals: string[];
  contradictions: string[];
};

type KeywordRule = {
  label: string;
  weight: number;
  test: (text: string) => boolean;
};

type HistoryPoint = {
  coherence: number;
  risk: number;
};

const clamp = (n: number, min = 0, max = 100) => Math.max(min, Math.min(max, n));

const hasAny = (text: string, patterns: RegExp[]) => patterns.some((pattern) => pattern.test(text));

const normalize = (input: string) =>
  input
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

const DOMAIN_RULES: Record<FMDomain, RegExp[]> = {
  work: [
    /\bjob\b/,
    /\bwork\b/,
    /\bemployer\b/,
    /\binterview\b/,
    /\bapplication\b/,
    /\bresume\b/,
    /\braise\b/,
    /\bpay\b/,
    /\bhours\b/,
    /\bshift\b/,
    /\bboss\b/,
    /\bmanager\b/,
  ],
  housing: [
    /\bhousing\b/,
    /\bapartment\b/,
    /\brent\b/,
    /\blandlord\b/,
    /\beviction\b/,
    /\bstay\b/,
    /\bcouch\b/,
    /\bshelter\b/,
    /\blive\b/,
    /\blease\b/,
  ],
  legal: [
    /\bpo\b/,
    /\bprobation\b/,
    /\bparole\b/,
    /\bcourt\b/,
    /\bcase manager\b/,
    /\bjudge\b/,
    /\blegal\b/,
    /\bcompliance\b/,
    /\bviolation\b/,
    /\bhearing\b/,
  ],
  money: [
    /\bmoney\b/,
    /\bbills?\b/,
    /\bdebt\b/,
    /\bpayment\b/,
    /\bpaid\b/,
    /\bowe\b/,
    /\bcredit\b/,
    /\bloan\b/,
    /\bfinancial\b/,
  ],
  recovery: [
    /\bsober\b/,
    /\brelapse\b/,
    /\bmeeting\b/,
    /\brecovery\b/,
    /\burges?\b/,
    /\busing\b/,
    /\bclean\b/,
    /\btreatment\b/,
    /\bprogram\b/,
  ],
  relationships: [
    /\bfamily\b/,
    /\bpartner\b/,
    /\bwife\b/,
    /\bhusband\b/,
    /\bkids?\b/,
    /\bchild\b/,
    /\bmom\b/,
    /\bdad\b/,
    /\baunt\b/,
    /\btrust\b/,
  ],
  health: [
    /\bhealth\b/,
    /\bdoctor\b/,
    /\bappointment\b/,
    /\btherapy\b/,
    /\banxiety\b/,
    /\bdepression\b/,
    /\bsleep\b/,
    /\bmeds?\b/,
  ],
  general: [],
};

const SIGNAL_RULES: Record<keyof FMSocialState, KeywordRule[]> = {
  defensiveness: [
    { label: "dismissive opener", weight: 25, test: (t) => /^(whatever|fine|idc|i don't care)\b/.test(t) },
    { label: "system blame", weight: 20, test: (t) => /\b(system is rigged|nobody cares|what's the point)\b/.test(t) },
    { label: "victim rejection", weight: 25, test: (t) => /\b(not trying to be a victim|don't treat me like)\b/.test(t) },
    { label: "irritation", weight: 18, test: (t) => /\b(tired of|sick of|leave me alone|stop asking)\b/.test(t) },
  ],
  overwhelm: [
    { label: "everything stacked", weight: 30, test: (t) => /\b(everything stacked up|too much|all at once|overwhelmed)\b/.test(t) },
    { label: "multi-domain overload", weight: 24, test: (t) => /\b(and then).*(and then|and)\b/.test(t) },
    { label: "doesn't know where to start", weight: 26, test: (t) => /\b(don't know what to fix first|don't know where to start)\b/.test(t) },
    { label: "mental flooding", weight: 20, test: (t) => /\b(can't think|my head is spinning|too much going on)\b/.test(t) },
  ],
  shame: [
    { label: "self-attack", weight: 30, test: (t) => /\b(i keep screwing everything up|i'm sick of myself|i'm a mess)\b/.test(t) },
    { label: "embarrassment", weight: 24, test: (t) => /\b(embarrassing|ashamed|guilty)\b/.test(t) },
    { label: "deflated language", weight: 18, test: (t) => /\b(discouraged|stuck|defeated)\b/.test(t) },
    { label: "failure framing", weight: 20, test: (t) => /\b(i failed|i dropped the ball|i messed up)\b/.test(t) },
  ],
  urgency: [
    { label: "deadline", weight: 35, test: (t) => /\b(by friday|by monday|tomorrow|today|this week|deadline)\b/.test(t) },
    { label: "immediate need", weight: 28, test: (t) => /\b(i need something now|need this fast|right away|asap)\b/.test(t) },
    { label: "high consequence", weight: 24, test: (t) => /\b(eviction|court|landlord|hearing|job offer)\b/.test(t) },
  ],
  trust: [
    { label: "open disclosure", weight: 20, test: (t) => /\b(honestly|truth is|to be real|i need help)\b/.test(t) },
    { label: "specificity", weight: 16, test: (t) => /\b\d+\b/.test(t) || /\b(friday|landlord|case manager|appointment)\b/.test(t) },
    { label: "asks for collaboration", weight: 18, test: (t) => /\b(can we|help me|want to build)\b/.test(t) },
  ],
  proof_need: [
    { label: "explicit proof request", weight: 45, test: (t) => /\b(proof|packet|letter|document|something i can show)\b/.test(t) },
    { label: "third-party audience", weight: 35, test: (t) => /\b(landlord|employer|court|judge|po|probation|parole|case manager)\b/.test(t) },
    { label: "verification ask", weight: 28, test: (t) => /\b(verify|verification|timestamp|signature)\b/.test(t) },
  ],
  activation: [
    { label: "positive momentum", weight: 28, test: (t) => /\b(good day|getting traction|finally doing better|made progress)\b/.test(t) },
    { label: "completed actions", weight: 24, test: (t) => /\b(got to work on time|made two calls|applied|attended|paid)\b/.test(t) },
    { label: "future intention", weight: 16, test: (t) => /\b(i'm ready|let's do it|i want to move)\b/.test(t) },
  ],
  engagement: [
    { label: "one-word answer", weight: -35, test: (t) => /^(fine|whatever|okay|ok|idk)\.?$/.test(t) },
    { label: "short vague answer", weight: -20, test: (t) => t.split(" ").length <= 4 },
    { label: "detailed response", weight: 20, test: (t) => t.split(" ").length >= 12 },
    { label: "names concrete events", weight: 18, test: (t) => /\b(work|court|landlord|meeting|application|appointment)\b/.test(t) },
  ],
};

function scoreDomain(text: string): { primary: FMDomain; secondary: FMDomain[]; reasons: string[] } {
  const scores: Record<FMDomain, number> = {
    work: 0,
    housing: 0,
    legal: 0,
    money: 0,
    recovery: 0,
    relationships: 0,
    health: 0,
    general: 0,
  };

  const reasons: string[] = [];

  (Object.keys(DOMAIN_RULES) as FMDomain[]).forEach((domain) => {
    DOMAIN_RULES[domain].forEach((pattern) => {
      if (pattern.test(text)) {
        scores[domain] += 10;
        reasons.push(`domain:${domain}:${pattern.source}`);
      }
    });
  });

  const ranked = Object.entries(scores)
    .sort((a, b) => b[1] - a[1])
    .map(([domain, score]) => ({ domain: domain as FMDomain, score }));

  const primary = ranked[0].score > 0 ? ranked[0].domain : "general";
  const secondary = ranked
    .filter((entry) => entry.domain !== primary && entry.score >= 10)
    .slice(0, 2)
    .map((entry) => entry.domain);

  return { primary, secondary, reasons };
}

function scoreSocialState(text: string): {
  social: FMSocialState;
  matched_signals: string[];
} {
  const matched_signals: string[] = [];

  let defensiveness = 0;
  let overwhelm = 0;
  let shame = 0;
  let urgency = 0;
  let trust = 30;
  let proof_need = 0;
  let activation = 0;
  let engagement = 50;

  const keys = Object.keys(SIGNAL_RULES) as (keyof FMSocialState)[];

  keys.forEach((key) => {
    SIGNAL_RULES[key].forEach((rule) => {
      if (rule.test(text)) {
        matched_signals.push(`${key}:${rule.label}`);

        switch (key) {
          case "defensiveness":
            defensiveness += rule.weight;
            break;
          case "overwhelm":
            overwhelm += rule.weight;
            break;
          case "shame":
            shame += rule.weight;
            break;
          case "urgency":
            urgency += rule.weight;
            break;
          case "trust":
            trust += rule.weight;
            break;
          case "proof_need":
            proof_need += rule.weight;
            break;
          case "activation":
            activation += rule.weight;
            break;
          case "engagement":
            engagement += rule.weight;
            break;
        }
      }
    });
  });

  if (defensiveness > 50) trust -= 15;
  if (shame > 50) trust -= 8;
  if (overwhelm > 60) activation -= 10;
  if (activation > 50) shame -= 6;
  if (proof_need > 50) urgency += 10;

  return {
    social: {
      defensiveness: clamp(defensiveness),
      overwhelm: clamp(overwhelm),
      shame: clamp(shame),
      urgency: clamp(urgency),
      trust: clamp(trust),
      proof_need: clamp(proof_need),
      activation: clamp(activation),
      engagement: clamp(engagement),
    },
    matched_signals,
  };
}

function detectContradictions(text: string): string[] {
  const contradictions: string[] = [];

  if (
    /\b(i'm doing better|i'm fine|doing okay)\b/.test(text) &&
    /\b(eviction|court|i messed up|i failed|overwhelmed|need something now)\b/.test(text)
  ) {
    contradictions.push("positive_surface_with_negative_load");
  }

  if (
    /\b(i don't care|whatever)\b/.test(text) &&
    /\b(landlord|court|job|friday|tomorrow|need)\b/.test(text)
  ) {
    contradictions.push("dismissive_tone_with_real_stakes");
  }

  if (
    /\b(i got this|i'm good)\b/.test(text) &&
    /\b(can't do it|don't know what to do|everything stacked up)\b/.test(text)
  ) {
    contradictions.push("confidence_with_overload");
  }

  return contradictions;
}

function chooseMode(
  social: FMSocialState,
  _domain_primary: FMDomain,
  text: string,
): { mode: FMMode; reasons: string[] } {
  const reasons: string[] = [];

  const explicitProofAsk = hasAny(text, [
    /\bsomething i can show\b/,
    /\bpacket\b/,
    /\bletter\b/,
    /\bdocument\b/,
    /\bproof\b/,
  ]);

  const urgentThirdParty =
    hasAny(text, [
      /\blandlord\b/,
      /\bemployer\b/,
      /\bcourt\b/,
      /\bjudge\b/,
      /\bpo\b/,
      /\bcase manager\b/,
    ]) && social.urgency >= 35;

  if (social.proof_need >= 55 || explicitProofAsk || urgentThirdParty) {
    reasons.push("mode:proof_packet");
    return { mode: "proof_packet", reasons };
  }

  if (social.overwhelm >= 60) {
    reasons.push("mode:triage");
    return { mode: "triage", reasons };
  }

  if (social.trust <= 30 || social.defensiveness >= 55 || social.engagement <= 20) {
    reasons.push("mode:low_trust");
    return { mode: "low_trust", reasons };
  }

  if ((social.shame >= 55 || social.overwhelm >= 45) && social.activation <= 35) {
    reasons.push("mode:micro_step");
    return { mode: "micro_step", reasons };
  }

  if (
    social.activation >= 55 &&
    hasAny(text, [/\b(good day|did better|on time|made calls?|applied|paid|attended)\b/])
  ) {
    reasons.push("mode:momentum_capture");
    return { mode: "momentum_capture", reasons };
  }

  reasons.push("mode:standard_coaching");
  return { mode: "standard_coaching", reasons };
}

function computeConfidence(
  matchedSignals: string[],
  contradictions: string[],
  domain_primary: FMDomain,
  social: FMSocialState,
): number {
  let confidence = 40;

  if (matchedSignals.length >= 3) confidence += 18;
  if (matchedSignals.length >= 5) confidence += 10;
  if (domain_primary !== "general") confidence += 12;
  if (contradictions.length > 0) confidence -= 10;
  if (social.engagement <= 20) confidence -= 8;

  return clamp(confidence);
}

export function inferFMState(input: string): FMInference {
  const text = normalize(input);
  const domain = scoreDomain(text);
  const { social, matched_signals } = scoreSocialState(text);
  const contradictions = detectContradictions(text);
  const modeDecision = chooseMode(social, domain.primary, text);
  const confidence = computeConfidence(
    matched_signals,
    contradictions,
    domain.primary,
    social,
  );

  return {
    domain_primary: domain.primary,
    domain_secondary: domain.secondary,
    social_state: social,
    mode: modeDecision.mode,
    confidence,
    reasons: [...domain.reasons, ...modeDecision.reasons],
    matched_signals,
    contradictions,
  };
}

export function runInference({
  obstacles,
  focus,
  history = [],
}: {
  obstacles: string[];
  focus: string;
  history?: HistoryPoint[];
}) {
  const text = `${focus} ${obstacles.join(" ")}`;
  const inference = inferFMState(text);

  let coherence = 0.4;
  let risk = 0.4;

  coherence += inference.social_state.activation / 250;
  coherence += inference.social_state.trust / 400;
  coherence -= inference.social_state.overwhelm / 350;
  coherence -= inference.social_state.shame / 450;

  risk += inference.social_state.urgency / 180;
  risk += inference.social_state.overwhelm / 220;
  risk += inference.social_state.proof_need / 500;

  if (inference.domain_primary === "housing" || inference.domain_primary === "legal") {
    risk += 0.1;
  }

  if (history.length > 0) {
    const last = history[history.length - 1];

    if (last.coherence > 0.6) {
      coherence += 0.05;
    }

    if (last.risk > 0.7) {
      risk += 0.05;
    }
  }

  coherence = Math.min(1, Math.max(0, coherence));
  risk = Math.min(1, Math.max(0, risk));

  let state = "stuck";

  if (coherence > 0.55) {
    state = "moving";
  }

  if (coherence > 0.7) {
    state = "building";
  }

  if (coherence > 0.85) {
    state = "proving";
  }

  return {
    coherence,
    risk,
    state,
    social_state: inference.social_state,
    mode: inference.mode,
    domain_primary: inference.domain_primary,
    domain_secondary: inference.domain_secondary,
    inference_confidence: inference.confidence,
    inference_reasons: inference.reasons,
    matched_signals: inference.matched_signals,
    contradictions: inference.contradictions,
  };
}
