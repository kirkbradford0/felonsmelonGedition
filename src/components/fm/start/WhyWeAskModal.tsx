// SPARKY EDITION — "Why we ask" bottom-sheet modal. Ported from Idea-Repo Vite.

"use client";

import { motion, AnimatePresence } from "framer-motion";

const PARAGRAPHS = [
  "People impacted by the justice system face different barriers based on their sex and gender identity. Employment discrimination, housing restrictions, and support program eligibility can all vary significantly.",
  "By understanding how you identify, Felons Melon can surface the resources, legal aid organizations, and reentry pathways most relevant to your specific situation — helping you move forward faster.",
  "This information is stored only on your device and is never shared with law enforcement, parole officers, employers, courts, or any third party.",
  'If you prefer not to answer right now, select "To Be Determined" — you will still receive full access to all program features.',
];

type WhyWeAskModalProps = {
  isOpen: boolean;
  onClose: () => void;
};

export default function WhyWeAskModal({ isOpen, onClose }: WhyWeAskModalProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            animate={{ opacity: 1 }}
            className="fixed inset-0 z-40 bg-black/70"
            exit={{ opacity: 0 }}
            initial={{ opacity: 0 }}
            onClick={onClose}
          />

          {/* Bottom sheet */}
          <motion.div
            animate={{ y: 0 }}
            className="fixed bottom-0 left-0 right-0 z-50 mx-auto max-w-lg rounded-t-3xl p-6 pb-10"
            exit={{ y: "100%" }}
            initial={{ y: "100%" }}
            style={{ background: "#1a1a22", borderTop: "1px solid #2a2a35" }}
            transition={{ type: "spring", damping: 28, stiffness: 300 }}
          >
            {/* Handle */}
            <div
              className="mx-auto mb-6 h-1 w-10 rounded-full"
              style={{ background: "#2a2a35" }}
            />

            <h3 className="mb-5 text-xl font-bold text-fm-text">
              Why we ask about sex
            </h3>

            {PARAGRAPHS.map((para, i) => (
              <p
                className="mb-3 text-sm leading-relaxed text-fm-muted-cool last:mb-0"
                key={i}
              >
                {para}
              </p>
            ))}

            <button
              className="fm-btn-primary mt-6 w-full text-sm"
              onClick={onClose}
              type="button"
            >
              Got it
            </button>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
