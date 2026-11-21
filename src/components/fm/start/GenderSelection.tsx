// SPARKY EDITION — Gender selection screen.
// Ported from Idea-Repo Vite. Adapted to Next.js + saves into our deep intake answers store.

"use client";

import { motion } from "framer-motion";
import { useState } from "react";
import { useRouter } from "next/navigation";
import FMLogo from "./FMLogo";
import GenderCard from "./GenderCard";
import WhyWeAskModal from "./WhyWeAskModal";
import {
  loadDeepIntakeAnswers,
  saveDeepIntakeAnswers,
} from "../../../lib/fm-info-release-policy";

const PAGE_VARIANTS = {
  initial: { opacity: 0, y: 30 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.5 } },
  exit: { opacity: 0, y: -30, transition: { duration: 0.35 } },
};

const CONTAINER_VARIANTS = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.15, delayChildren: 0.25 },
  },
};

const CARD_VARIANTS = {
  hidden: { opacity: 0, y: 44, scale: 0.92 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.45, ease: "easeOut" as const },
  },
};

/* ── Inline SVG avatar illustrations ── */

function MaleIcon() {
  return (
    <svg width="82" height="120" viewBox="0 0 82 120" fill="none" aria-hidden="true">
      <circle cx="41" cy="21" r="16" stroke="#39FF14" strokeWidth="2.5" />
      <path
        d="M19 56 Q22 40 41 38 Q60 40 63 56 L67 96 L55 96 L51 73 L31 73 L27 96 L15 96 Z"
        stroke="#39FF14"
        strokeWidth="2.5"
        fill="none"
      />
      <path d="M15 96 L11 118 M67 96 L71 118" stroke="#39FF14" strokeWidth="2.5" />
      <path d="M19 56 L7 79 M63 56 L75 79" stroke="#39FF14" strokeWidth="2" />
    </svg>
  );
}

function FemaleIcon() {
  return (
    <svg width="82" height="120" viewBox="0 0 82 120" fill="none" aria-hidden="true">
      <circle cx="41" cy="20" r="15" stroke="#39FF14" strokeWidth="2.5" />
      <path
        d="M27 38 Q29 35 41 34 Q53 35 55 38 L61 62 Q51 57 41 57 Q31 57 21 62 Z"
        stroke="#39FF14"
        strokeWidth="2.5"
        fill="#39FF1411"
      />
      <path d="M21 62 L15 112 M61 62 L67 112" stroke="#39FF14" strokeWidth="2" />
      <path
        d="M15 112 Q41 106 67 112 L67 118 Q41 113 15 118 Z"
        stroke="#39FF14"
        strokeWidth="2"
        fill="#39FF1411"
      />
      <path d="M27 38 L15 62 M55 38 L67 62" stroke="#39FF14" strokeWidth="2" />
    </svg>
  );
}

function TBDIcon() {
  return (
    <svg width="80" height="80" viewBox="0 0 80 80" fill="none" aria-hidden="true">
      <circle
        cx="40"
        cy="40"
        r="34"
        stroke="#39FF14"
        strokeWidth="2"
        strokeDasharray="6 3"
      />
      <text
        x="40"
        y="53"
        textAnchor="middle"
        fontSize="38"
        fontWeight="700"
        fill="#39FF14"
        fontFamily="Inter, sans-serif"
      >
        ?
      </text>
    </svg>
  );
}

const GENDER_OPTIONS = [
  { id: "male" as const, label: "Male", icon: <MaleIcon /> },
  { id: "female" as const, label: "Female", icon: <FemaleIcon /> },
  { id: "tbd" as const, label: "To Be Determined", icon: <TBDIcon /> },
];

type GenderId = (typeof GENDER_OPTIONS)[number]["id"];

export default function GenderSelection() {
  const router = useRouter();
  const [selected, setSelected] = useState<GenderId | null>(null);
  const [locked, setLocked] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  const handleSelect = (id: GenderId) => {
    if (locked) return;
    setSelected(id);
    setLocked(true);

    // Save into deep intake answers store as l0_gender (Layer 0 — entrance ramp)
    const existing = loadDeepIntakeAnswers();
    saveDeepIntakeAnswers({ ...existing, l0_gender: id });

    // Brief pause for the selected card animation, then advance to /onboarding
    setTimeout(() => router.push("/onboarding"), 520);
  };

  return (
    <motion.div
      animate="animate"
      className="relative flex min-h-screen w-full flex-col items-center justify-center bg-fm-bg-deep px-4"
      exit="exit"
      initial="initial"
      variants={PAGE_VARIANTS}
    >
      <FMLogo className="absolute left-5 top-5 z-50" />

      {/* Heading */}
      <motion.div
        animate={{ opacity: 1, y: 0 }}
        className="mb-10 text-center"
        initial={{ opacity: 0, y: -16 }}
        transition={{ delay: 0.1, duration: 0.5 }}
      >
        <h1 className="mb-4 text-2xl font-semibold leading-snug text-fm-text md:text-3xl">
          Select the sex you identify as
        </h1>
        <button
          className="fm-why-link"
          onClick={() => setModalOpen(true)}
          type="button"
        >
          Why we ask ⓘ
        </button>
      </motion.div>

      {/* Cards */}
      <motion.div
        animate="show"
        className="flex flex-row flex-wrap items-end justify-center gap-4"
        initial="hidden"
        variants={CONTAINER_VARIANTS}
      >
        {GENDER_OPTIONS.map((opt) => (
          <motion.div key={opt.id} variants={CARD_VARIANTS}>
            <GenderCard
              disabled={locked}
              icon={opt.icon}
              label={opt.label}
              onClick={() => handleSelect(opt.id)}
              selected={selected === opt.id}
            />
          </motion.div>
        ))}
      </motion.div>

      <WhyWeAskModal isOpen={modalOpen} onClose={() => setModalOpen(false)} />
    </motion.div>
  );
}
