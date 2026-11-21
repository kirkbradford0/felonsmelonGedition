// SPARKY EDITION — Gender selection card. Ported from Idea-Repo Vite.

"use client";

import { motion } from "framer-motion";
import type { ReactNode } from "react";

type GenderCardProps = {
  label: string;
  icon: ReactNode;
  selected: boolean;
  disabled: boolean;
  onClick: () => void;
};

export default function GenderCard({
  label,
  icon,
  selected,
  disabled,
  onClick,
}: GenderCardProps) {
  return (
    <motion.button
      className={[
        "fm-card-onboarding",
        "relative flex h-60 w-40 select-none flex-col items-center justify-end overflow-hidden",
        "focus:outline-none focus-visible:ring-2 focus-visible:ring-fm-green",
        "sm:h-64 sm:w-44",
        selected ? "fm-card-onboarding-selected" : "",
        disabled ? "pointer-events-none" : "",
      ].join(" ")}
      disabled={disabled}
      onClick={onClick}
      type="button"
      whileHover={disabled ? {} : { scale: 1.04 }}
      whileTap={disabled ? {} : { scale: 0.97 }}
    >
      {/* Illustration area */}
      <div className="flex w-full flex-1 items-center justify-center p-4">
        {icon}
      </div>

      {/* Label banner */}
      <div
        className="w-full py-3 text-center text-sm font-semibold tracking-wide"
        style={{
          background: selected
            ? "linear-gradient(135deg, #39FF1422 0%, #39FF1411 100%)"
            : "rgba(42,42,53,0.9)",
          borderTop: `1px solid ${selected ? "#39FF14" : "#2a2a35"}`,
          color: selected ? "#39FF14" : "#f0f0f0",
          transition: "all 0.2s ease",
        }}
      >
        {label}
      </div>

      {/* Selection ring */}
      {selected && (
        <motion.div
          animate={{ opacity: 1 }}
          className="pointer-events-none absolute inset-0 rounded-2xl"
          initial={{ opacity: 0 }}
          style={{ border: "2px solid #39FF14" }}
          transition={{ duration: 0.15 }}
        />
      )}
    </motion.button>
  );
}
