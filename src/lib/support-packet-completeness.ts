import type { SupportPacketData } from "../types/support-packet";

export type SupportPacketCompletenessItem = {
  id: string;
  label: string;
  complete: boolean;
  fixHref: string;
};

export function getSupportPacketCompleteness(data: SupportPacketData) {
  const items: SupportPacketCompletenessItem[] = [
    {
      id: "identity",
      label: "Basic identity",
      complete: Boolean(data.fullName || data.preferredName),
      fixHref: "/support-packet/intake#basic-identity",
    },
    {
      id: "contact",
      label: "Contact info",
      complete: Boolean(data.email || data.phone),
      fixHref: "/support-packet/intake#basic-identity",
    },
    {
      id: "work",
      label: "Current work snapshot",
      complete: Boolean(data.currentRole || data.currentEmployer || data.employmentStatus),
      fixHref: "/support-packet/intake#current-work",
    },
    {
      id: "goals",
      label: "Goal or next step",
      complete: Boolean(data.targetJob || data.goal30 || data.goal90),
      fixHref: "/support-packet/intake#goals",
    },
    {
      id: "credibility",
      label: "Growth and credibility",
      complete: Boolean(data.whyTakeChance || data.biggestChange || data.mostProudOf),
      fixHref: "/support-packet/intake#growth-credibility",
    },
    {
      id: "resume",
      label: "Resume attachment",
      complete: Boolean(data.resumeFileName && data.resumeText),
      fixHref: "/support-packet/intake#resume-attachment",
    },
  ];
  const missing = items.filter((item) => !item.complete);

  return {
    items,
    missing,
    ready: missing.length === 0,
  };
}

