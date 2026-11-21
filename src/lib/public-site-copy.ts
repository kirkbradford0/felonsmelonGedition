export const PUBLIC_SITE_NAME = "Felon's Melon";

export const PUBLIC_SUPPORT_EMAIL =
  process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? "support@felonsmelon.com";

export const PUBLIC_PRICING_COPY = {
  launchSummary: "Felon's Melon is free to start.",
  coreTools: "Core planning and progress tools are free during the current launch phase.",
  optionalTools: "Optional paid tools, such as PDF support packet export, may be offered separately.",
  noPaidUpgrade: "No paid upgrade is required to start.",
  exportNote: "Preview is free. Export may require an optional unlock later.",
} as const;

export const PUBLIC_DATA_COPY = {
  provided: "What you may provide: account info, check-ins, goals, budget entries, support packet details, coach interactions, and contact or support messages.",
  collectedWhy: "Why it is collected: to create your account, help build plans, personalize support, track progress, generate optional support packets, improve safety and support, and improve the product.",
  sharing: "Sharing rule: nothing should be auto-shared with employers, courts, probation or parole, family, sponsors, or organizations without your action and consent.",
  limits: "What is not promised: we do not claim HIPAA, clinical care, legal representation, guaranteed outcomes, or encrypted vault features unless those are explicitly implemented.",
} as const;

export const PUBLIC_MARKETING_PROOF_EXAMPLES = [
  {
    body: "Used the packet flow to organize work history, responsibilities, and follow-through into one place before deciding what to share.",
    label: "Joyce example",
    title: "A cleaner packet without fake polish",
  },
  {
    body: "Used repeatedly to pressure-test packet structure, narrative framing, and proof organization before anything went public.",
    label: "Founder use",
    title: "Built from direct day-to-day use",
  },
] as const;

export const PUBLIC_FIRST_TEN_MINUTES = [
  "Create a free account and keep the public rules in view.",
  "Pick the first lane that matches what you need help with right now.",
  "Answer the opening setup questions so the first plan is real.",
  "Land on a dashboard that points to the next move instead of a wall of demo widgets.",
] as const;

export const PUBLIC_FOOTER_LINKS = [
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
  { href: "/contact", label: "Contact" },
] as const;
