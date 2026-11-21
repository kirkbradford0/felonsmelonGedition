export type PartnerDeckSlide = {
  slide_order: number;
  slide_title: string;
  slide_content: string;
  slide_type: "text" | "metric" | "quote";
};

export const STATE_PARTNER_DECK_SLIDES: PartnerDeckSlide[] = [
  {
    slide_order: 1,
    slide_title: "Felon's Melon — State & Institutional Partnership Frame",
    slide_content:
      "Employment-first reentry OS built by someone who lived the pipeline. FM converts chaos into narrative, proof, and executable plans — then scores readiness for employers and partners.",
    slide_type: "text",
  },
  {
    slide_order: 2,
    slide_title: "Problem — Record defines trajectory after release",
    slide_content:
      "Most reentry tools are either job boards, therapy apps, or paperwork. None coordinate employment, recovery, narrative, and proof in one longitudinal system with coach lane separation.",
    slide_type: "text",
  },
  {
    slide_order: 3,
    slide_title: "Proof of Concept — Live on felonsmelon.com",
    slide_content:
      "• Nikola disambiguation at entry (Engine A)\n• Sparky mirror session + substance quarantine\n• 45-question intake → narrative letter → 7-day battle plan\n• 21 free cognitive modules + FM Score\n• Coach router with crisis handoff to Gabriel",
    slide_type: "metric",
  },
  {
    slide_order: 4,
    slide_title: "Utah / CUCF Partnership Lane",
    slide_content:
      "Built for counselors like Tina Carlson (CUCF) and executive partners like Jared Garcia (UDC): FM gives structured intake, employer-ready narrative, and check-in proof without replacing human counselors.",
    slide_type: "text",
  },
  {
    slide_order: 5,
    slide_title: "Monetization — Engine C (Employer-side)",
    slide_content:
      "Free member tier → Pro $19.99 → Premium +$9.99 → ULTRA $40. FM Score inversely tied to price. Recruiter arm + temp service gated by 90-day check-ins. Kirk's Seat: FM holds one equal share in every active pod.",
    slide_type: "metric",
  },
  {
    slide_order: 6,
    slide_title: "Data Doctrine — Privacy-first, consent-gated",
    slide_content:
      "User data never shared without explicit per-event consent. State partners see aggregate readiness metrics and partnership frames — not raw intake without authorization.",
    slide_type: "text",
  },
  {
    slide_order: 7,
    slide_title: "Ask — Pilot with UDC / CUCF cohort",
    slide_content:
      "90-day pilot: 25–50 supervised-release participants. FM handles intake, narrative, module progression, and employer brief generation. Partners receive monthly aggregate outcomes + individual packets only with member consent.",
    slide_type: "quote",
  },
  {
    slide_order: 8,
    slide_title: "Contact — Kirk Bradford, Founder",
    slide_content:
      "KirkBradford0@gmail.com · (385) 307-3911\nSupervised release ends July 16, 2026. FM built from Tbilisi, Georgia starting August 2026 — past has purpose, doesn't define geography.",
    slide_type: "text",
  },
];