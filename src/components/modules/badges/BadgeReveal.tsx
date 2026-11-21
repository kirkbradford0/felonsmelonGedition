"use client";

import { motion } from "framer-motion";

export default function BadgeReveal({
  badgeKey,
  label,
  description,
}: {
  badgeKey: string;
  label: string;
  description: string;
}) {
  return (
    <motion.div
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-[rgba(255,215,0,0.35)] bg-[rgba(255,215,0,0.08)] p-4 shadow-[0_0_24px_rgba(255,215,0,0.12)]"
      initial={{ opacity: 0, y: 10 }}
      key={badgeKey}
      transition={{ duration: 0.28, ease: "easeOut" }}
    >
      <p className="text-xs uppercase tracking-[0.2em] text-[var(--fm-gold-light)]">
        Badge unlocked
      </p>
      <h3 className="mt-2 text-lg font-semibold text-[var(--fm-cream)]">{label}</h3>
      <p className="mt-2 text-sm leading-6 text-[var(--fm-muted)]">{description}</p>
    </motion.div>
  );
}

