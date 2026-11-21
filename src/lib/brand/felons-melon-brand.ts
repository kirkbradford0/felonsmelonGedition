/**
 * Felons Melon brand asset manifest — two visual modes.
 * All UI text must be rendered in HTML/CSS, not baked into generated images.
 */

export type BrandMode = "product" | "premium";

export interface BrandColorTokens {
  background: string;
  primary: string;
  secondary: string;
  accent: string;
  text: string;
  muted: string;
  border: string;
}

export interface BrandCopyTokens {
  headline: string;
  subheadline: string;
  primaryCta: string;
  secondaryCta: string;
  supportLine: string;
  taglines: string[];
}

export interface BrandModeConfig {
  mode: BrandMode;
  label: string;
  description: string;
  visualLanguage: string[];
  colors: BrandColorTokens;
  copy: BrandCopyTokens;
}

export const PRODUCT_BRAND: BrandModeConfig = {
  mode: "product",
  label: "Product Mode",
  description: "App UI, coach avatars, onboarding, mobile dashboard, user tools.",
  visualLanguage: [
    "black",
    "neon green",
    "deep green",
    "watermelon accents",
    "comic noir",
    "coach badges",
    "dashboard cards",
  ],
  colors: {
    background: "#050805",
    primary: "#00ff41",
    secondary: "#0d3d1a",
    accent: "#e85d4c",
    text: "#f5f0e8",
    muted: "#6b7c6e",
    border: "rgba(0, 255, 65, 0.25)",
  },
  copy: {
    headline: "Recovery, Reinvented.",
    subheadline:
      "Employment-first coaching, documents, narratives, and opportunity matching for people rebuilding under pressure.",
    primaryCta: "Start Free Interview",
    secondaryCta: "See How It Works",
    supportLine:
      "Felons Melon helps you turn stuck moments into usable options: job narratives, resumes, proof documents, scripts, plans, and next steps.",
    taglines: [
      "Opportunity, Upgraded.",
      "We don't chase change. We build it.",
      "Build your next life.",
      "Options, upgraded.",
      "Freedom earned. Future built.",
      "Your next move, made usable.",
    ],
  },
};

export const PREMIUM_BRAND: BrandModeConfig = {
  mode: "premium",
  label: "Premium Mode",
  description: "Landing page, employer-facing pages, investor/partner screens, trust-building sections.",
  visualLanguage: [
    "black marble",
    "deep green",
    "gold",
    "lotus",
    "city skyline",
    "broken-chain symbolism",
    "executive dashboard",
    "cinematic lighting",
  ],
  colors: {
    background: "#0b1220",
    primary: "#10b981",
    secondary: "#064e3b",
    accent: "#f5c451",
    text: "#f8fafc",
    muted: "#94a3b8",
    border: "rgba(245, 196, 81, 0.25)",
  },
  copy: {
    headline: "Recovery, Reinvented.",
    subheadline:
      "Employment-first coaching, documents, narratives, and opportunity matching for people rebuilding under pressure.",
    primaryCta: "Start Free Interview",
    secondaryCta: "See How It Works",
    supportLine:
      "Felons Melon helps you turn stuck moments into usable options: job narratives, resumes, proof documents, scripts, plans, and next steps.",
    taglines: [
      "Opportunity, Upgraded.",
      "We don't chase change. We build it.",
      "Build your next life.",
      "Options, upgraded.",
      "Freedom earned. Future built.",
      "Your next move, made usable.",
    ],
  },
};

export const EMPLOYER_SECTION_COPY = {
  headline: "Better screening. Better stories. Better hires.",
  body: "Felons Melon helps candidates translate lived experience, work history, readiness, and recovery progress into employer-readable narratives and screening sheets.",
} as const;

export const COACH_SECTION_COPY = {
  headline: "Meet Sparky and Nikola",
  body: "Sparky expands options when pressure steals your words. Nikola turns chaos into systems. When the tone is wrong, Felons Melon switches modes instead of forcing one personality on every person.",
} as const;

export const BRAND_SAFETY_RULES = [
  "Do not use generated images with misspelled text as final UI text.",
  "If using image backgrounds, recreate all brand words in HTML/CSS.",
  "Avoid over-sexualized brand presentation.",
  "Sparky can be confident, playful, stylish, and bold, but the product must remain trustworthy.",
  "Keep energy powerful, not thirsty.",
] as const;

export function getBrandMode(mode: BrandMode): BrandModeConfig {
  return mode === "premium" ? PREMIUM_BRAND : PRODUCT_BRAND;
}