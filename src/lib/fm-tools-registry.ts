import type { FMToolRegistryItem } from "../types/fm-dashboard";

export function getFMToolsRegistry(): FMToolRegistryItem[] {
  return [
    {
      id: "money-is-a-tool",
      title: "Money is a Tool",
      description: "Learn how money can create time, safety, flexibility, and breathing room.",
      state: "ready",
    },
    {
      id: "credit-iq",
      title: "Credit IQ",
      description: "Decode your credit score, see what moves it, and estimate how much better tiers can save.",
      href: "/fm-tools/credit-iq",
      state: "ready",
    },
    {
      id: "debt-reduces-options",
      title: "Debt Reduces Options",
      description: "See how debt pressure can reduce choices and how to start naming it clearly.",
      state: "ready",
    },
    {
      id: "trade-lab",
      title: "Trade Lab",
      description: "Learn money discipline, risk, and process before real trading decisions.",
      state: "coming_soon",
    },
    {
      id: "letter-generator",
      title: "Letter Generator",
      description: "Create clear letters based on your situation, goals, and supporting context.",
      href: "/pro/defense-letter",
      state: "ready",
    },
    {
      id: "story-builder",
      title: "Story Builder",
      description: "Build the context layer that explains what happened and what changed.",
      href: "/narrative",
      state: "ready",
    },
    {
      id: "proof-builder",
      title: "Proof Builder",
      description: "Turn actions, receipts, and follow-through into a stronger progress record.",
      href: "/proof",
      state: "ready",
    },
    {
      id: "hyperjobs",
      title: "HyperJobs",
      description: "Score jobs against your resume, tailor the kit, and track live applications inside FM.",
      href: "/hyperjobs",
      state: "ready",
    },
    {
      id: "employment-engine",
      title: "Employment Engine",
      description: "Turn intake and proof into cover letters, follow-ups, and interview prep for real roles.",
      href: "/employment",
      state: "ready",
    },
    {
      id: "job-engine",
      title: "Job Engine",
      description: "Daily ops board for saved roles, application status, and coach nudges while you hunt.",
      href: "/job-engine",
      state: "ready",
    },
    {
      id: "coaches",
      title: "FM Coaches",
      description: "Nikola, Sparky, and the coach router — structured help for jobs, recovery, and pressure.",
      href: "/app/coach",
      state: "ready",
    },
    {
      id: "onboarding-v2",
      title: "Onboarding + Narrative",
      description: "Gate A–C interview, goals, editable week-one plan, and narrative letter generation.",
      href: "/interview",
      state: "ready",
    },
  ];
}
