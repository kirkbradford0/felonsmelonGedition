export type IntroExample = {
  title: string;
  label: string;
  badge: string;
  support: string;
  body?: string;
  evidence?: {
    cue: string;
    detail: string;
  }[];
};

export type IntroCoach = {
  name: string;
  role: string;
  headline: string;
  support: string;
  body: string;
};

export type IntroHowItWorksCard = {
  title: string;
  body: string;
  support?: string;
};

export const introLandingContent = {
  nikola: {
    name: "Nikola",
    role: "Default coach",
    headline: "Start with Nikola.",
    support:
      "He is the first guide in Felon's Melon, built to turn progress into a usable record before the details scatter.",
    body:
      "Most people change in ways nobody can prove. That becomes a problem. Felon's Melon helps you track what changed, explain it clearly, and build proof that it's real.",
  },
  examples: {
    narrative: {
      title: "Narrative",
      label: "Narrative",
      badge: "Progress record",
      support: "The written record of what changed and why it matters.",
      body:
        "Over the last 60 days, I've become more consistent at work, more deliberate under stress, and more reliable in communication. The change is simple: I stopped reacting the same way.",
    },
    proof: {
      title: "Proof",
      label: "Proof",
      badge: "Evidence log",
      support: "The evidence behind the progress record.",
      evidence: [
        { cue: "Tracked", detail: "14 daily check-ins completed" },
        { cue: "Recorded", detail: "3 job applications submitted" },
        { cue: "Recorded", detail: "2 housing steps completed" },
        { cue: "Verified", detail: "21-day streak" },
        { cue: "Reviewed", detail: "weekly goals" },
      ],
    },
  } satisfies Record<"narrative" | "proof", IntroExample>,
  howItWorks: {
    label: "How Narrative + Proof work",
    headline:
      "Felon's Melon helps you turn daily effort into something real you can use.",
    emphasis: "Narrative explains the change. Proof shows the pattern.",
    cards: [
      {
        title: "Narrative",
        body:
          "A structured explanation of your situation, progress, and direction.",
      },
      {
        title: "Proof",
        body:
          "A growing record of actions, consistency, and follow-through over time.",
      },
      {
        title: "Where they can be used",
        body:
          "Work, housing, recovery programs, court or probation conversations, family situations, and personal planning.",
      },
      {
        title: "How it starts",
        body:
          "Answer a few questions, get a focused plan, and begin building progress you can show - not just describe.",
      },
      {
        title: "Letter Generator",
        body:
          "Turn your Narrative and Proof into a clear letter for work, housing, court, recovery, family, or support situations.",
        support:
          "It helps you explain your progress, show your effort, and ask for the next opportunity with more structure and less stress.",
      },
    ],
  },
  cta: {
    headline: "Start the progress record. Build the proof.",
    coachLine: "Bring the three biggest obstacles. We'll work from there.",
    primaryLabel: "Start with Nikola",
    href: "/intake",
  },
};
