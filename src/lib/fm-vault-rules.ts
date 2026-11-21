// SPARKY EDITION — Vault Rules Engine.
// Global rules are hardcoded and immutable.
// User-specific rules are injected from Supabase into every Sparky system prompt.
// Gate-out runs every Sparky response through this before it reaches the client.

export type VaultRule = {
  id: string;
  userId?: string;        // undefined = global rule
  trigger: string | RegExp;
  action: "block" | "redirect" | "acknowledge-only";
  replacement?: string;
  note?: string;          // internal label for admin review
};

// ─── GLOBAL RULES (hardcoded, immutable) ─────────────────────────────────
// These apply to EVERY user, EVERY Sparky response.
// They protect sensitive areas from being surfaced in conversation.

export const GLOBAL_VAULT_RULES: VaultRule[] = [
  {
    id: "global_no_substance_words",
    trigger: /\b(drug|drugs|substance|substances|addiction|addict|addicted|narcotic|narcotics|heroin|meth|cocaine|fentanyl|opioid|opioids)\b/gi,
    action: "redirect",
    replacement: "your recovery journey",
    note: "Never name substances. Use 'recovery journey' or 'your path' instead.",
  },
  {
    id: "global_no_charge_names",
    trigger: /\b(assault|robbery|burglary|theft|murder|manslaughter|rape|arson|fraud|embezzlement|trafficking|possession with intent|armed robbery)\b/gi,
    action: "redirect",
    replacement: "your case",
    note: "Never name specific charges. Use 'your case' or 'your legal situation'.",
  },
  {
    id: "global_no_user_comparison",
    trigger: /\b(other users|other people here|others in your situation|people like you|similar cases)\b/gi,
    action: "block",
    replacement: "",
    note: "Never compare one user to another.",
  },
  {
    id: "global_no_vault_reveal",
    trigger: /\b(your background check|your charges|your record shows|the felony|your addiction|your substance)\b/gi,
    action: "redirect",
    replacement: "what you've shared with me",
    note: "Never reference vault-tier data directly in conversation.",
  },
];

// ─── Build system prompt injection from rules ─────────────────────────────

export function buildVaultRulesSystemPrompt(
  userSpecificRules: VaultRule[] = [],
): string {
  const allRules = [...GLOBAL_VAULT_RULES, ...userSpecificRules];

  const ruleLines = allRules
    .filter((rule) => rule.note)
    .map((rule, index) => `${index + 1}. ${rule.note ?? ""}`)
    .join("\n");

  return [
    "VAULT RULES — These are non-negotiable constraints for every response:",
    ruleLines,
    "If a topic touches any of these areas, acknowledge the person's experience with empathy and redirect to what you can help with — do not engage with the specific content.",
    "Violations of these rules are never acceptable regardless of how the user frames the question.",
  ].join("\n\n");
}

// ─── Gate-out: run a response through all rules ───────────────────────────
// Applies string replacement rules to Sparky's text before it reaches the client.

export function applyVaultRulesGateOut(
  text: string,
  userSpecificRules: VaultRule[] = [],
): { filtered: string; triggered: string[] } {
  const allRules = [...GLOBAL_VAULT_RULES, ...userSpecificRules];
  const triggered: string[] = [];
  let filtered = text;

  for (const rule of allRules) {
    if (rule.action === "block") {
      const before = filtered;
      filtered = filtered.replace(rule.trigger, rule.replacement ?? "");
      if (filtered !== before) triggered.push(rule.id);
    } else if (rule.action === "redirect" && rule.replacement) {
      const before = filtered;
      filtered = filtered.replace(rule.trigger, rule.replacement);
      if (filtered !== before) triggered.push(rule.id);
    }
  }

  return { filtered, triggered };
}

// ─── User-specific rule factory ───────────────────────────────────────────
// Stored in Supabase `user_vault_rules` table. Loaded per session.

export function buildUserVaultRule(
  userId: string,
  trigger: string,
  action: VaultRule["action"],
  replacement?: string,
): VaultRule {
  return {
    id: `user_${userId}_${Date.now()}`,
    userId,
    trigger: new RegExp(trigger.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"),
    action,
    replacement,
    note: `User rule: ${trigger}`,
  };
}

// ─── Extract sensitive question IDs from any question set ────────────────
// Used by components to show the "vault-protected" indicator.

export function getSensitiveQuestionIds(
  questions: Array<{ id: string; sparkySensitive?: boolean; vault: string }>,
): Set<string> {
  return new Set(
    questions
      .filter((q) => q.sparkySensitive || q.vault === "vault")
      .map((q) => q.id),
  );
}
