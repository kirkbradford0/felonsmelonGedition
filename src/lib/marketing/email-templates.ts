// SPINGO campaign email templates.
//
// Pure functions only. Nothing here sends, stores, or logs anything.
// Every marketing template must carry: an honest description of what is
// actually available, no invented employer relationships, no manufactured
// urgency, no testimonials, and an unsubscribe + postal address.

export type TemplateCategory = "marketing" | "transactional";

export type TemplateId =
  | "campaign-initial"
  | "campaign-initial-plain"
  | "welcome"
  | "account-confirmation"
  | "narrative-saved"
  | "employment-interest-confirmation"
  | "follow-up-day-4"
  | "follow-up-day-10"
  | "unsubscribe-confirmation"
  | "preferences-updated";

export type MergeFields = {
  firstName?: string;
  link: string;
  unsubscribeUrl: string;
  preferencesUrl: string;
  postalAddress: string;
  senderName: string;
};

export type EmailTemplate = {
  id: TemplateId;
  category: TemplateCategory;
  purpose: string;
  subject: string;
  preheader: string;
  text: string;
  html: string | null;
  requiredFields: Array<keyof MergeFields>;
};

export const CAMPAIGN_LINK_PARAMS = "?src=email&campaign=spingo&v=";

export const UNSUBSCRIBE_PLACEHOLDER = "{{unsubscribe_url}}";

const FOOTER_TEXT = [
  "",
  "—",
  "Felons Melon is a free starting point. It is not a law firm, staffing agency, or background-check service.",
  "You received this because you asked us to contact you or because you have an existing relationship with Felons Melon.",
  "Change what you receive: {{preferences_url}}",
  "Unsubscribe: {{unsubscribe_url}}",
  "{{postal_address}}",
].join("\n");

function wrapHtml(bodyHtml: string) {
  return [
    '<div style="background:#f7f4ef;padding:24px 12px;font-family:Arial,Helvetica,sans-serif;color:#111111;">',
    '<div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e4ded4;border-radius:16px;padding:28px 24px;">',
    bodyHtml,
    '<hr style="border:none;border-top:1px solid #e4ded4;margin:24px 0 16px;" />',
    '<p style="font-size:12px;line-height:20px;color:#6b6459;margin:0 0 8px;">Felons Melon is a free starting point. It is not a law firm, staffing agency, or background-check service.</p>',
    '<p style="font-size:12px;line-height:20px;color:#6b6459;margin:0 0 8px;">You received this because you asked us to contact you or because you have an existing relationship with Felons Melon.</p>',
    '<p style="font-size:12px;line-height:20px;color:#6b6459;margin:0 0 8px;"><a href="{{preferences_url}}" style="color:#111111;">Change what you receive</a> &nbsp;|&nbsp; <a href="{{unsubscribe_url}}" style="color:#111111;">Unsubscribe</a></p>',
    '<p style="font-size:12px;line-height:20px;color:#6b6459;margin:0;">{{postal_address}}</p>',
    "</div>",
    "</div>",
  ].join("");
}

function heading(text: string) {
  return `<h1 style="font-size:24px;line-height:32px;margin:0 0 16px;color:#111111;">${text}</h1>`;
}

function paragraph(text: string) {
  return `<p style="font-size:15px;line-height:24px;color:#33302a;margin:0 0 14px;">${text}</p>`;
}

function bulletList(items: string[]) {
  return `<ul style="font-size:15px;line-height:24px;color:#33302a;margin:0 0 14px;padding-left:20px;">${items
    .map((item) => `<li style="margin:0 0 8px;">${item}</li>`)
    .join("")}</ul>`;
}

function button(href: string, label: string) {
  return `<p style="margin:22px 0;"><a href="${href}" style="background:#111111;color:#ffffff;text-decoration:none;padding:14px 22px;border-radius:999px;font-size:15px;font-weight:bold;display:inline-block;">${label}</a></p>`;
}

export const EMAIL_TEMPLATES: Record<TemplateId, EmailTemplate> = {
  "campaign-initial": {
    id: "campaign-initial",
    category: "marketing",
    purpose: "Primary campaign email. Honest split of what exists today vs. what is still being built.",
    subject: "Need a Job or a Narrative?",
    preheader: "A felony shouldn't be the end of your story.",
    requiredFields: [
      "firstName",
      "link",
      "unsubscribeUrl",
      "preferencesUrl",
      "postalAddress",
      "senderName",
    ],
    text: [
      "Hi {{first_name}},",
      "",
      "A felony shouldn't be the end of your story.",
      "",
      "Felons Melon is building a free starting point for people who want help finding work, help organizing their side of the story, or both.",
      "",
      "What is available today:",
      "- A private narrative workspace you can start free, save, and come back to.",
      "- An employment-interest registration so we know what kind of work you are looking for.",
      "",
      "What is still being built:",
      "- Matching to employers. We are developing the employment network now. Joining does not guarantee an interview, job offer, or placement.",
      "",
      "Start here: {{link}}",
      "",
      "No payment is required. No employer relationship is promised.",
      FOOTER_TEXT,
    ].join("\n"),
    html: wrapHtml(
      [
        heading("Need a Job or a Narrative?"),
        paragraph("Hi {{first_name}},"),
        paragraph("<strong>A felony shouldn't be the end of your story.</strong>"),
        paragraph(
          "Felons Melon is building a free starting point for people who want help finding work, help organizing their side of the story, or both.",
        ),
        paragraph("<strong>What is available today:</strong>"),
        bulletList([
          "A private narrative workspace you can start free, save, and come back to.",
          "An employment-interest registration so we know what kind of work you are looking for.",
        ]),
        paragraph("<strong>What is still being built:</strong>"),
        bulletList([
          "Matching to employers. We are developing the employment network now. Joining does not guarantee an interview, job offer, or placement.",
        ]),
        button("{{link}}", "Start free"),
        paragraph("No payment is required. No employer relationship is promised."),
      ].join(""),
    ),
  },

  "campaign-initial-plain": {
    id: "campaign-initial-plain",
    category: "marketing",
    purpose: "Plain-text-only variant of the primary campaign email for clients that strip HTML.",
    subject: "Need a Job or a Narrative?",
    preheader: "A felony shouldn't be the end of your story.",
    requiredFields: [
      "firstName",
      "link",
      "unsubscribeUrl",
      "preferencesUrl",
      "postalAddress",
      "senderName",
    ],
    text: [
      "Hi {{first_name}},",
      "",
      "A felony shouldn't be the end of your story.",
      "",
      "Felons Melon is building a free starting point for people who want help finding work, help organizing their side of the story, or both.",
      "",
      "Available today: a private narrative workspace you can start free, save, and come back to, and an employment-interest registration so we know what work you are looking for.",
      "Still being built: matching to employers. Joining does not guarantee an interview, job offer, or placement.",
      "",
      "Start here: {{link}}",
      "",
      "No payment is required. No employer relationship is promised.",
      FOOTER_TEXT,
    ].join("\n"),
    html: null,
  },

  welcome: {
    id: "welcome",
    category: "transactional",
    purpose: "Sent after account creation. Confirms the account and points at the member's chosen starting path.",
    subject: "Welcome to Felons Melon",
    preheader: "Your account is ready.",
    requiredFields: ["firstName", "link", "preferencesUrl", "postalAddress", "senderName"],
    text: [
      "Hi {{first_name}},",
      "",
      "Your Felons Melon account is ready.",
      "",
      "You can start a private narrative draft, register employment interest, or both from one account. Nothing is charged.",
      "",
      "Pick up where you left off: {{link}}",
      "",
      "Your narrative is private by default. We do not share it with employers or anyone else unless you turn sharing on yourself.",
      FOOTER_TEXT,
    ].join("\n"),
    html: wrapHtml(
      [
        heading("Welcome to Felons Melon"),
        paragraph("Hi {{first_name}},"),
        paragraph("Your account is ready."),
        paragraph(
          "You can start a private narrative draft, register employment interest, or both from one account. Nothing is charged.",
        ),
        button("{{link}}", "Pick up where you left off"),
        paragraph(
          "Your narrative is private by default. We do not share it with employers or anyone else unless you turn sharing on yourself.",
        ),
      ].join(""),
    ),
  },

  "account-confirmation": {
    id: "account-confirmation",
    category: "transactional",
    purpose: "Account confirmation and sign-in guidance. No marketing offer.",
    subject: "Confirm your Felons Melon account",
    preheader: "One step left to use your account.",
    requiredFields: ["link", "preferencesUrl", "postalAddress", "senderName"],
    text: [
      "Hello,",
      "",
      "Use this link to confirm your account: {{link}}",
      "",
      "If you did not create this account, you can ignore this email.",
      "",
      "Nothing is charged for an account.",
      FOOTER_TEXT,
    ].join("\n"),
    html: wrapHtml(
      [
        heading("Confirm your account"),
        paragraph("Use the button below to confirm your account."),
        button("{{link}}", "Confirm my account"),
        paragraph("If you did not create this account, you can ignore this email."),
      ].join(""),
    ),
  },

  "narrative-saved": {
    id: "narrative-saved",
    category: "transactional",
    purpose: "Confirms a narrative draft was saved so a member can trust that returning will restore it.",
    subject: "Your narrative draft is saved",
    preheader: "Sign back in and continue where you stopped.",
    requiredFields: ["firstName", "link", "unsubscribeUrl", "preferencesUrl", "postalAddress", "senderName"],
    text: [
      "Hi {{first_name}},",
      "",
      "Your narrative draft was saved. You can leave the site and sign back in on another day to continue editing it.",
      "",
      "Continue your draft: {{link}}",
      "",
      "Your narrative stays private unless you turn sharing on. A narrative is your own account; we cannot promise it will change a legal proceeding or an employment decision.",
      FOOTER_TEXT,
    ].join("\n"),
    html: wrapHtml(
      [
        heading("Your narrative draft is saved"),
        paragraph("Hi {{first_name}},"),
        paragraph(
          "You can leave the site and sign back in on another day to continue editing it.",
        ),
        button("{{link}}", "Continue your draft"),
        paragraph(
          "Your narrative stays private unless you turn sharing on. A narrative is your own account; we cannot promise it will change a legal proceeding or an employment decision.",
        ),
      ].join(""),
    ),
  },

  "employment-interest-confirmation": {
    id: "employment-interest-confirmation",
    category: "transactional",
    purpose: "Confirms employment-interest registration with the honest non-promise notice attached.",
    subject: "We received your employment interest",
    preheader: "What happens next, and what we cannot promise.",
    requiredFields: ["firstName", "link", "unsubscribeUrl", "preferencesUrl", "postalAddress", "senderName"],
    text: [
      "Hi {{first_name}},",
      "",
      "We received your employment-interest registration.",
      "",
      "Felons Melon is developing its employment network. Joining does not guarantee an interview, job offer, or placement.",
      "",
      "You can update your interest or add skills any time: {{link}}",
      "",
      "We will only contact you about employment through the contact method you chose. Change that any time in your preferences.",
      FOOTER_TEXT,
    ].join("\n"),
    html: wrapHtml(
      [
        heading("We received your employment interest"),
        paragraph("Hi {{first_name}},"),
        paragraph("Felons Melon is developing its employment network."),
        paragraph(
          "<strong>Joining does not guarantee an interview, job offer, or placement.</strong>",
        ),
        button("{{link}}", "Update your interest"),
        paragraph(
          "We will only contact you about employment through the contact method you chose. Change that any time in your preferences.",
        ),
      ].join(""),
    ),
  },

  "follow-up-day-4": {
    id: "follow-up-day-4",
    category: "marketing",
    purpose: "Optional day-4 follow-up for consenting recipients. Reminder, not pressure.",
    subject: "Still want to start your narrative or employment interest?",
    preheader: "The free starting point is still open.",
    requiredFields: ["firstName", "link", "unsubscribeUrl", "preferencesUrl", "postalAddress", "senderName"],
    text: [
      "Hi {{first_name}},",
      "",
      "A short reminder, not a countdown: the free starting point is still open.",
      "",
      "You can start a private narrative draft, register employment interest, or both: {{link}}",
      "",
      "If it is not useful to you, you can stop these emails with one click below. No hard feelings.",
      FOOTER_TEXT,
    ].join("\n"),
    html: wrapHtml(
      [
        heading("Still want to start?"),
        paragraph("Hi {{first_name}},"),
        paragraph("A short reminder, not a countdown: the free starting point is still open."),
        paragraph(
          "You can start a private narrative draft, register employment interest, or both.",
        ),
        button("{{link}}", "Start free"),
        paragraph(
          "If it is not useful to you, you can stop these emails with one click below. No hard feelings.",
        ),
      ].join(""),
    ),
  },

  "follow-up-day-10": {
    id: "follow-up-day-10",
    category: "marketing",
    purpose: "Optional day-10 follow-up and last email in the consenting sequence.",
    subject: "Last note from Felons Melon",
    preheader: "This is the last follow-up in this sequence.",
    requiredFields: ["firstName", "link", "unsubscribeUrl", "preferencesUrl", "postalAddress", "senderName"],
    text: [
      "Hi {{first_name}},",
      "",
      "This is the last follow-up in this sequence. If it is not for you, that is completely fine.",
      "",
      "If you ever want a private place to start a narrative or register employment interest, it is here: {{link}}",
      "",
      "You can unsubscribe below at any time.",
      FOOTER_TEXT,
    ].join("\n"),
    html: wrapHtml(
      [
        heading("Last note from Felons Melon"),
        paragraph("Hi {{first_name}},"),
        paragraph(
          "This is the last follow-up in this sequence. If it is not for you, that is completely fine.",
        ),
        paragraph(
          "If you ever want a private place to start a narrative or register employment interest, it is here.",
        ),
        button("{{link}}", "Open Felons Melon"),
        paragraph("You can unsubscribe below at any time."),
      ].join(""),
    ),
  },

  "unsubscribe-confirmation": {
    id: "unsubscribe-confirmation",
    category: "transactional",
    purpose: "One-click unsubscribe confirmation. States exactly what stops.",
    subject: "You are unsubscribed",
    preheader: "Marketing email is off.",
    requiredFields: ["preferencesUrl"],
    text: [
      "You are unsubscribed from Felons Melon marketing email.",
      "",
      "You will still receive transactional messages about your own account if you use it.",
      "",
      "If this was a mistake, you can turn email back on: {{preferences_url}}",
      FOOTER_TEXT,
    ].join("\n"),
    html: wrapHtml(
      [
        heading("You are unsubscribed"),
        paragraph("You are unsubscribed from Felons Melon marketing email."),
        paragraph(
          "You will still receive transactional messages about your own account if you use it.",
        ),
        paragraph("If this was a mistake, you can turn email back on."),
      ].join(""),
    ),
  },

  "preferences-updated": {
    id: "preferences-updated",
    category: "transactional",
    purpose: "Confirms a preference change and restates the current settings.",
    subject: "Your communication preferences were updated",
    preheader: "Here is what you will receive now.",
    requiredFields: ["preferencesUrl"],
    text: [
      "Your communication preferences were updated.",
      "",
      "You can review or change them any time: {{preferences_url}}",
      "",
      "Transactional messages about your own account are not affected by marketing preferences.",
      FOOTER_TEXT,
    ].join("\n"),
    html: wrapHtml(
      [
        heading("Your preferences were updated"),
        paragraph("Your communication preferences were updated."),
        button("{{preferences_url}}", "Review preferences"),
        paragraph(
          "Transactional messages about your own account are not affected by marketing preferences.",
        ),
      ].join(""),
    ),
  },
};

export const MARKETING_TEMPLATE_IDS: TemplateId[] = Object.values(EMAIL_TEMPLATES)
  .filter((template) => template.category === "marketing")
  .map((template) => template.id);

export const TRANSACTIONAL_TEMPLATE_IDS: TemplateId[] = Object.values(EMAIL_TEMPLATES)
  .filter((template) => template.category === "transactional")
  .map((template) => template.id);

const MERGE_PATTERN = /\{\{([a-z_]+)\}\}/g;

const ALLOWED_MERGE_FIELDS: Array<keyof MergeFields> = [
  "firstName",
  "link",
  "unsubscribeUrl",
  "preferencesUrl",
  "postalAddress",
  "senderName",
];

function toCamelCase(name: string): string {
  return name.replace(/_([a-z])/g, (_match, letter: string) => letter.toUpperCase());
}

function resolveMergeField(name: string): keyof MergeFields | null {
  const camel = toCamelCase(name);
  return ALLOWED_MERGE_FIELDS.includes(camel as keyof MergeFields)
    ? (camel as keyof MergeFields)
    : null;
}

export function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function isValidHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function safeFill(template: string, fields: MergeFields, mode: "html" | "text") {
  return template.replace(MERGE_PATTERN, (_match, placeholder: string) => {
    const field = resolveMergeField(placeholder);

    if (!field) {
      throw new Error(`Unknown merge field: ${placeholder}`);
    }

    const raw = fields[field];

    if (typeof raw !== "string" || !raw.trim()) {
      throw new Error(`Missing merge field: ${placeholder}`);
    }

    return mode === "html" ? escapeHtml(raw) : raw;
  });
}

export type RenderedEmail = {
  id: TemplateId;
  category: TemplateCategory;
  subject: string;
  preheader: string;
  text: string;
  html: string | null;
};

export function renderTemplate(id: TemplateId, fields: MergeFields): RenderedEmail {
  const template = EMAIL_TEMPLATES[id];

  if (!template) {
    throw new Error(`Unknown email template: ${id}`);
  }

  for (const field of template.requiredFields) {
    const value = fields[field];

    if (typeof value !== "string" || !value.trim()) {
      throw new Error(`Template ${id} requires merge field: ${field}`);
    }
  }

  if (!isValidHttpUrl(fields.link)) {
    throw new Error("link must be an absolute http(s) URL");
  }

  if (!isValidHttpUrl(fields.unsubscribeUrl)) {
    throw new Error("unsubscribeUrl must be an absolute http(s) URL");
  }

  if (!isValidHttpUrl(fields.preferencesUrl)) {
    throw new Error("preferencesUrl must be an absolute http(s) URL");
  }

  return {
    id: template.id,
    category: template.category,
    subject: template.subject,
    preheader: template.preheader,
    text: safeFill(template.text, fields, "text"),
    html: template.html ? safeFill(template.html, fields, "html") : null,
  };
}

/** Merge-field names referenced by a template string, as canonical field names. */
export function collectMergeFields(template: string) {
  const found = new Set<string>();

  for (const match of template.matchAll(MERGE_PATTERN)) {
    const field = resolveMergeField(match[1]);

    if (field) {
      found.add(field);
    }
  }

  return Array.from(found);
}

export type ComplianceIssue = {
  templateId: TemplateId;
  rule: string;
  detail: string;
};

// Language that must never appear in a Felons Melon campaign. Kept deliberately
// blunt: the point is to catch a bad draft before Kirk sees it, not to be clever.
const BANNED_PHRASES: Array<{ rule: string; pattern: RegExp; detail: string }> = [
  {
    rule: "manufactured-urgency",
    pattern: /\b(act now|hurry|last chance|limited time|expires today|don'?t miss out|urgent)\b/i,
    detail: "Manufactured urgency is not allowed in Felons Melon campaigns.",
  },
  {
    rule: "guaranteed-outcome",
    // Negative forms ("does not guarantee an interview") are the honest
    // disclaimer and must not trip the rule.
    pattern:
      /(?<!not )(?<!n't )(?<!no )(?<!cannot )\b(guarantee(d|s)?\b[^.!?]{0,40}\b(job|interview|placement|employment|hired)\b|job guaranteed|we will get you hired)\b/i,
    detail: "No guaranteed employment outcomes may be claimed.",
  },
  {
    rule: "invented-employers",
    pattern: /\b(our partner employers|employers waiting|we have \d+ employers|our employer network is hiring)\b/i,
    detail: "No employer relationships may be implied unless verified and approved.",
  },
  {
    rule: "testimonial",
    pattern: /\b(testimonial|five-star review|success story from [a-z]+)\b/i,
    detail: "No testimonials without verified, per-person release.",
  },
  {
    rule: "unverified-legal-claim",
    pattern: /\b(expunge guaranteed|will clear your record|guaranteed legal outcome)\b/i,
    detail: "No legal outcome may be promised.",
  },
];

export function findTemplateComplianceIssues(id: TemplateId): ComplianceIssue[] {
  const template = EMAIL_TEMPLATES[id];

  if (!template) {
    return [];
  }

  const corpus = [template.subject, template.preheader, template.text, template.html ?? ""].join(
    "\n",
  );
  const issues: ComplianceIssue[] = [];

  for (const rule of BANNED_PHRASES) {
    if (rule.pattern.test(corpus)) {
      issues.push({ templateId: id, rule: rule.rule, detail: rule.detail });
    }
  }

  return issues;
}

export function auditAllTemplates(): ComplianceIssue[] {
  return (Object.keys(EMAIL_TEMPLATES) as TemplateId[]).flatMap(findTemplateComplianceIssues);
}

export function findBannedPhraseIssues(corpus: string): ComplianceIssue[] {
  return BANNED_PHRASES.filter((rule) => rule.pattern.test(corpus)).map((rule) => ({
    templateId: "campaign-initial",
    rule: rule.rule,
    detail: rule.detail,
  }));
}
