"use client";

import type { CharacterDossierData } from "../../lib/fm-character-dossier";

type CharacterDossierViewProps = {
  dossier: CharacterDossierData;
  isFounderPreview?: boolean;
};

export default function CharacterDossierView({
  dossier,
  isFounderPreview = false,
}: CharacterDossierViewProps) {
  return (
    <article className="fm-dossier-root relative overflow-hidden bg-[#060606] text-[#f2ede4]">
      {/* Scoped editorial stylesheet faithful to Kirk's standalone HTML dossier */}
      <style jsx global>{`
        @import url("https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Serif+Display:ital@0;1&family=DM+Mono:wght@400;500&family=DM+Sans:wght@300;400;500;600&display=swap");

        .fm-dossier-root {
          --d-black: #060606;
          --d-ink: #0e0e0e;
          --d-card: #141414;
          --d-card2: #1a1a1a;
          --d-border: #242424;
          --d-white: #f2ede4;
          --d-cream: #e8e0d0;
          --d-muted: #777777;
          --d-dim: #555555;
          --d-green: #00ff41;
          --d-green-d: #00cc33;
          --d-gold: #c9a84c;
          --d-gold-d: #b59238;
          --d-red: #e8325a;
          --d-mono: "DM Mono", ui-monospace, monospace;
          --d-sans: "DM Sans", system-ui, sans-serif;
          --d-serif: "DM Serif Display", Georgia, serif;
          --d-display: "Bebas Neue", Impact, sans-serif;
          font-family: var(--d-sans);
          line-height: 1.6;
        }

        @keyframes fmDossierScanline {
          0% {
            transform: translateY(-100%);
          }
          100% {
            transform: translateY(100vh);
          }
        }

        .fm-dossier-scanline {
          animation: fmDossierScanline 8s linear infinite;
        }

        @media print {
          .fm-dossier-no-print {
            display: none !important;
          }
          .fm-dossier-root {
            background: #060606 !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          .fm-dossier-hero {
            min-height: auto !important;
            page-break-after: always;
          }
          .fm-dossier-section {
            break-inside: avoid;
          }
        }
      `}</style>

      {/* Subtle Grain Overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 opacity-[0.045]"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 512 512' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23g)'/%3E%3C/svg%3E\")",
        }}
      />

      {/* ══ HERO ══════════════════════════════════════════════ */}
      <section
        className="fm-dossier-hero relative z-10 flex min-h-[82vh] flex-col justify-end overflow-hidden p-6 sm:p-10 md:p-14"
        style={{
          background:
            "linear-gradient(to top, #060606 0%, transparent 60%), linear-gradient(135deg, rgba(0,255,65,0.035) 0%, transparent 50%), #060606",
        }}
      >
        {/* Grid */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              "linear-gradient(rgba(0,255,65,0.025) 1px, transparent 1px), linear-gradient(90deg, rgba(0,255,65,0.025) 1px, transparent 1px)",
            backgroundSize: "80px 80px",
          }}
        />
        {/* Scanline */}
        <div
          aria-hidden="true"
          className="fm-dossier-scanline pointer-events-none absolute left-0 right-0 top-0 h-[2px]"
          style={{
            background:
              "linear-gradient(to right, transparent, rgba(0,255,65,0.18), transparent)",
          }}
        />

        {/* Top Left Eyebrow */}
        <div className="absolute left-6 top-6 sm:left-10 sm:top-10 md:left-14 md:top-12">
          <div
            className="flex items-center gap-2.5 text-[10px] uppercase tracking-[0.26em] text-[#00FF41]"
            style={{ fontFamily: "var(--d-mono)" }}
          >
            <span className="inline-block h-[1px] w-4 bg-[#00FF41]" />
            <span>{dossier.eyebrow}</span>
            {isFounderPreview && (
              <span className="ml-2 rounded border border-[#c9a84c]/40 bg-[#c9a84c]/10 px-2 py-0.5 text-[9px] text-[#c9a84c]">
                FOUNDER EXAMPLE
              </span>
            )}
          </div>
        </div>

        {/* Top Right Verification Badge */}
        <div className="absolute right-6 top-6 flex flex-col items-end gap-1.5 sm:right-10 sm:top-10 md:right-14 md:top-12">
          <div
            className="inline-flex items-center gap-2 border border-[#00FF41]/25 bg-[#00FF41]/[0.06] px-3.5 py-1.5 text-[10px] uppercase tracking-[0.2em] text-[#00FF41]"
            style={{ fontFamily: "var(--d-mono)" }}
          >
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#00FF41]" />
            <span>{dossier.verifiedBadgeLabel}</span>
          </div>
          <div
            className="text-[10px] tracking-[0.12em] text-[#666]"
            style={{ fontFamily: "var(--d-mono)" }}
          >
            {dossier.locationDateLabel}
          </div>
        </div>

        {/* Hero Main Content */}
        <div className="relative z-10 pt-24">
          <h1
            className="mb-3 text-[clamp(3.6rem,12vw,9.5rem)] leading-[0.86] tracking-[0.02em] text-[#f2ede4]"
            style={{ fontFamily: "var(--d-display)" }}
          >
            {dossier.firstNameLine}
            <span className="block text-[#00FF41]">{dossier.lastNameLine}</span>
          </h1>

          <p
            className="mb-7 text-[clamp(1.05rem,2.6vw,1.6rem)] italic text-[#c9a84c]"
            style={{ fontFamily: "var(--d-serif)" }}
          >
            {dossier.tagline}
          </p>

          {/* Tags */}
          {dossier.heroTags.length > 0 && (
            <div className="mb-8 flex flex-wrap gap-2">
              {dossier.heroTags.map((tag) => (
                <span
                  key={tag.label}
                  className={`border px-3 py-1.5 text-[10px] uppercase tracking-[0.15em] ${
                    tag.tone === "green"
                      ? "border-[#00FF41]/30 text-[#00cc33]"
                      : tag.tone === "gold"
                        ? "border-[#c9a84c]/30 text-[#c9a84c]"
                        : "border-[#242424] text-[#777]"
                  }`}
                  style={{ fontFamily: "var(--d-mono)" }}
                >
                  {tag.label}
                </span>
              ))}
            </div>
          )}

          {/* Hero Stats */}
          {dossier.heroStats.length > 0 && (
            <div className="flex flex-wrap gap-8 border-t border-[#242424] pt-7 sm:gap-10">
              {dossier.heroStats.map((stat) => (
                <div key={stat.label}>
                  <span
                    className="block text-[clamp(2rem,5vw,3.4rem)] leading-none text-[#00FF41]"
                    style={{ fontFamily: "var(--d-display)" }}
                  >
                    {stat.value}
                  </span>
                  <span
                    className="mt-1.5 block max-w-[140px] text-[9.5px] uppercase tracking-[0.16em] text-[#666]"
                    style={{ fontFamily: "var(--d-mono)" }}
                  >
                    {stat.label}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ══ BODY ══════════════════════════════════════════════ */}
      <div className="relative z-10 mx-auto max-w-[920px] px-5 py-10 sm:px-8 md:py-16">
        {/* OPENING STATEMENT */}
        <blockquote className="relative mb-12 border-l-[3px] border-[#00FF41] bg-[#141414] p-6 sm:p-10">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-4 top-[-0.8rem] text-[7rem] leading-none text-[#00FF41]/[0.07]"
            style={{ fontFamily: "var(--d-serif)" }}
          >
            &ldquo;
          </span>
          <p
            className="relative z-10 text-[clamp(1.08rem,2.6vw,1.38rem)] italic leading-[1.75] text-[#e8e0d0]"
            style={{ fontFamily: "var(--d-serif)" }}
          >
            {dossier.openingStatement}
          </p>
        </blockquote>

        {/* CHARACTER PROFILE */}
        <section className="fm-dossier-section mb-14 md:mb-20">
          <div
            className="mb-3.5 flex items-center gap-3 text-[10px] uppercase tracking-[0.24em] text-[#00FF41]"
            style={{ fontFamily: "var(--d-mono)" }}
          >
            <span>Character Profile</span>
            <span className="h-[1px] flex-1 bg-[#242424]" />
          </div>
          <h2
            className="mb-5 text-[clamp(2rem,5.5vw,3.4rem)] leading-[0.95] tracking-[0.04em] text-[#f2ede4]"
            style={{ fontFamily: "var(--d-display)" }}
          >
            {dossier.characterProfileHeadline.prefix}
            <em
              className="block text-[0.7em] italic tracking-[0.01em] text-[#00FF41]"
              style={{ fontFamily: "var(--d-serif)" }}
            >
              {dossier.characterProfileHeadline.emphasis}
            </em>
          </h2>
          <div className="space-y-4 text-[0.98rem] font-light leading-[1.9] text-[#9b9b9b]">
            {dossier.characterProfileParagraphs.map((paragraph, idx) => (
              <p key={idx}>{paragraph}</p>
            ))}
          </div>
        </section>

        {/* LIFE TIMELINE */}
        {dossier.timeline.length > 0 && (
          <section className="fm-dossier-section mb-14 md:mb-20">
            <div
              className="mb-3.5 flex items-center gap-3 text-[10px] uppercase tracking-[0.24em] text-[#00FF41]"
              style={{ fontFamily: "var(--d-mono)" }}
            >
              <span>Life Timeline — Unfiltered</span>
              <span className="h-[1px] flex-1 bg-[#242424]" />
            </div>
            <h2
              className="mb-6 text-[clamp(2rem,5.5vw,3.4rem)] leading-[0.95] tracking-[0.04em] text-[#f2ede4]"
              style={{ fontFamily: "var(--d-display)" }}
            >
              What actually
              <em
                className="block text-[0.7em] italic tracking-[0.01em] text-[#00FF41]"
                style={{ fontFamily: "var(--d-serif)" }}
              >
                happened.
              </em>
            </h2>

            <div
              className="relative pl-8"
              style={{
                backgroundImage:
                  "linear-gradient(to bottom, #00FF41, rgba(0,255,65,0.08))",
                backgroundSize: "1px calc(100% - 16px)",
                backgroundPosition: "0 8px",
                backgroundRepeat: "no-repeat",
              }}
            >
              {dossier.timeline.map((item) => {
                const dotColor =
                  item.tone === "red"
                    ? "#e8325a"
                    : item.tone === "gold"
                      ? "#c9a84c"
                      : "#00FF41";

                return (
                  <div key={item.id} className="relative pb-8 pl-3 last:pb-0">
                    <span
                      aria-hidden="true"
                      className="absolute -left-8 top-2 h-2 w-2 rounded-full"
                      style={{
                        backgroundColor: dotColor,
                        boxShadow: `0 0 0 3px #060606, 0 0 0 4px ${dotColor}`,
                      }}
                    />
                    <div
                      className="mb-1 text-[11px] uppercase tracking-[0.18em]"
                      style={{ fontFamily: "var(--d-mono)", color: dotColor }}
                    >
                      {item.year}
                    </div>
                    <h3
                      className="mb-1.5 text-[clamp(1.2rem,3vw,1.6rem)] tracking-[0.04em] text-[#f2ede4]"
                      style={{ fontFamily: "var(--d-display)" }}
                    >
                      {item.title}
                    </h3>
                    <p className="max-w-[620px] text-[0.9rem] leading-[1.8] text-[#888]">
                      {item.body}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* DOCUMENTED PROOF OF WORK */}
        {dossier.proofOfWork.length > 0 && (
          <section className="fm-dossier-section mb-14 md:mb-20">
            <div
              className="mb-3.5 flex items-center gap-3 text-[10px] uppercase tracking-[0.24em] text-[#00FF41]"
              style={{ fontFamily: "var(--d-mono)" }}
            >
              <span>Documented Proof of Work</span>
              <span className="h-[1px] flex-1 bg-[#242424]" />
            </div>
            <h2
              className="mb-6 text-[clamp(2rem,5.5vw,3.4rem)] leading-[0.95] tracking-[0.04em] text-[#f2ede4]"
              style={{ fontFamily: "var(--d-display)" }}
            >
              What was
              <em
                className="block text-[0.7em] italic tracking-[0.01em] text-[#00FF41]"
                style={{ fontFamily: "var(--d-serif)" }}
              >
                actually built.
              </em>
            </h2>

            <div className="grid grid-cols-1 gap-[1px] bg-[#242424] sm:grid-cols-2 md:grid-cols-4">
              {dossier.proofOfWork.map((card) => (
                <div
                  key={card.id}
                  className="bg-[#141414] p-5 transition hover:bg-[#1a1a1a]"
                >
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <span
                      className="text-[9.5px] uppercase tracking-[0.16em] text-[#666]"
                      style={{ fontFamily: "var(--d-mono)" }}
                    >
                      {card.label}
                    </span>
                    {card.verified && (
                      <span
                        className="text-[9px] font-medium uppercase text-[#00FF41]"
                        style={{ fontFamily: "var(--d-mono)" }}
                      >
                        ✓ VERIFIED
                      </span>
                    )}
                  </div>
                  <div className="text-[0.96rem] font-semibold leading-snug text-[#f2ede4]">
                    {card.value}
                  </div>
                  <span className="mt-1.5 block text-[0.76rem] italic text-[#777]">
                    {card.sub}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* HARD NUMBERS */}
        {dossier.hardNumbers.length > 0 && (
          <section className="fm-dossier-section mb-14 md:mb-20">
            <div
              className="mb-3.5 flex items-center gap-3 text-[10px] uppercase tracking-[0.24em] text-[#00FF41]"
              style={{ fontFamily: "var(--d-mono)" }}
            >
              <span>The Numbers</span>
              <span className="h-[1px] flex-1 bg-[#242424]" />
            </div>
            <h2
              className="mb-6 text-[clamp(2rem,5.5vw,3.4rem)] leading-[0.95] tracking-[0.04em] text-[#f2ede4]"
              style={{ fontFamily: "var(--d-display)" }}
            >
              Count it
              <em
                className="block text-[0.7em] italic tracking-[0.01em] text-[#00FF41]"
                style={{ fontFamily: "var(--d-serif)" }}
              >
                all.
              </em>
            </h2>

            <div className="grid grid-cols-2 gap-[1px] bg-[#242424] md:grid-cols-4">
              {dossier.hardNumbers.map((num, idx) => {
                const valColor =
                  num.tone === "gold"
                    ? "#c9a84c"
                    : num.tone === "white"
                      ? "#f2ede4"
                      : "#00FF41";

                return (
                  <div
                    key={`${num.label}-${idx}`}
                    className="relative bg-[#0e0e0e] p-5"
                    style={{
                      backgroundImage:
                        "linear-gradient(to right, #00FF41, transparent)",
                      backgroundSize: "100% 1px",
                      backgroundRepeat: "no-repeat",
                    }}
                  >
                    <span
                      className="mb-1.5 block text-[clamp(2rem,5vw,2.9rem)] leading-none"
                      style={{ fontFamily: "var(--d-display)", color: valColor }}
                    >
                      {num.value}
                    </span>
                    <span
                      className="block text-[9.5px] uppercase leading-relaxed tracking-[0.15em] text-[#666]"
                      style={{ fontFamily: "var(--d-mono)" }}
                    >
                      {num.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* EMPLOYER NARRATIVE */}
        {dossier.employerNarrativeParagraphs.length > 0 && (
          <section className="fm-dossier-section mb-14 md:mb-20">
            <div
              className="mb-3.5 flex items-center gap-3 text-[10px] uppercase tracking-[0.24em] text-[#00FF41]"
              style={{ fontFamily: "var(--d-mono)" }}
            >
              <span>Employer Narrative</span>
              <span className="h-[1px] flex-1 bg-[#242424]" />
            </div>
            <h2
              className="mb-6 text-[clamp(2rem,5.5vw,3.4rem)] leading-[0.95] tracking-[0.04em] text-[#f2ede4]"
              style={{ fontFamily: "var(--d-display)" }}
            >
              What you&apos;re
              <em
                className="block text-[0.7em] italic tracking-[0.01em] text-[#00FF41]"
                style={{ fontFamily: "var(--d-serif)" }}
              >
                actually getting.
              </em>
            </h2>

            <div className="space-y-4 border border-[#242424] border-t-2 border-t-[#c9a84c] bg-[#141414] p-6 text-[0.98rem] font-light leading-[1.9] text-[#a4a4a4] sm:p-10">
              {dossier.employerNarrativeParagraphs.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>
          </section>
        )}

        {/* CHARACTER REFERENCES */}
        {dossier.references.length > 0 && (
          <section className="fm-dossier-section mb-14 md:mb-20">
            <div
              className="mb-3.5 flex items-center gap-3 text-[10px] uppercase tracking-[0.24em] text-[#00FF41]"
              style={{ fontFamily: "var(--d-mono)" }}
            >
              <span>Character References — Available</span>
              <span className="h-[1px] flex-1 bg-[#242424]" />
            </div>
            <h2
              className="mb-6 text-[clamp(2rem,5.5vw,3.4rem)] leading-[0.95] tracking-[0.04em] text-[#f2ede4]"
              style={{ fontFamily: "var(--d-display)" }}
            >
              People who
              <em
                className="block text-[0.7em] italic tracking-[0.01em] text-[#00FF41]"
                style={{ fontFamily: "var(--d-serif)" }}
              >
                know the full story.
              </em>
            </h2>

            <div className="grid grid-cols-1 gap-[1px] bg-[#242424] sm:grid-cols-2 lg:grid-cols-3">
              {dossier.references.map((ref) => {
                const isGold = ref.accent === "gold";
                return (
                  <div
                    key={ref.id}
                    className={`border-l-2 bg-[#141414] p-5 ${
                      isGold ? "border-l-[#c9a84c]" : "border-l-[#00FF41]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-[0.96rem] font-semibold text-[#f2ede4]">
                        {ref.name}
                      </div>
                      {ref.witnessVerified && (
                        <span
                          className="text-[9px] uppercase text-[#00FF41]"
                          style={{ fontFamily: "var(--d-mono)" }}
                        >
                          WITNESS
                        </span>
                      )}
                    </div>
                    <span
                      className={`mb-2.5 mt-1 block text-[9.5px] uppercase tracking-[0.12em] ${
                        isGold ? "text-[#c9a84c]" : "text-[#00FF41]"
                      }`}
                      style={{ fontFamily: "var(--d-mono)" }}
                    >
                      {ref.role}
                    </span>
                    <p className="text-[0.83rem] italic leading-[1.65] text-[#808080]">
                      {ref.note}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* CLOSING STATEMENT */}
        <section className="fm-dossier-section relative mt-12 overflow-hidden border border-[#00FF41]/15 border-t-2 border-t-[#00FF41] bg-[#0e0e0e] p-7 sm:p-12">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-5 -right-2 text-[7rem] tracking-[0.1em] text-[#00FF41]/[0.035] sm:text-[9rem]"
            style={{ fontFamily: "var(--d-display)" }}
          >
            PROOF
          </span>
          <h2
            className="relative z-10 mb-5 text-[clamp(2.2rem,6vw,4rem)] leading-[0.9] tracking-[0.04em] text-[#f2ede4]"
            style={{ fontFamily: "var(--d-display)" }}
          >
            {dossier.closingHeadline.line1}
            <span className="block text-[#00FF41]">
              {dossier.closingHeadline.highlight}
            </span>
          </h2>
          <div className="relative z-10 max-w-[580px] space-y-4 text-[0.96rem] leading-[1.8] text-[#888]">
            {dossier.closingParagraphs.map((p, idx) => (
              <p key={idx}>{p}</p>
            ))}
            <p className="font-medium text-[#c9a84c]">{dossier.closingAccentLine}</p>
          </div>
        </section>
      </div>

      {/* ══ FOOTER ═════════════════════════════════════════════ */}
      <footer
        className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-t border-[#242424] px-6 py-7 text-[10px] uppercase tracking-[0.14em] text-[#666] sm:px-10"
        style={{ fontFamily: "var(--d-mono)" }}
      >
        <div>{dossier.generatedLabel}</div>
        <div className="inline-flex items-center gap-2 border border-[#00FF41]/25 bg-[#00FF41]/[0.06] px-3 py-1.5 text-[#00FF41]">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#00FF41]" />
          <span>
            {dossier.verifiedBadgeLabel} · SHA-256 Integrity
            {dossier.verificationCode ? ` · ${dossier.verificationCode}` : ""}
          </span>
        </div>
        <div className="text-[#777]">{dossier.footerContactLine}</div>
      </footer>
    </article>
  );
}
