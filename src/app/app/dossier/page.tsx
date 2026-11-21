"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import CharacterDossierView from "../../../components/narrative/CharacterDossierView";
import {
  FOUNDER_EXAMPLE_DOSSIER,
  buildCharacterDossierFromUserData,
  exportCharacterDossierHtml,
  loadUserDossierDraft,
  saveUserDossierDraft,
  type CharacterDossierData,
  type DossierProofCard,
  type DossierReferenceCard,
  type DossierTimelineItem,
} from "../../../lib/fm-character-dossier";
import { loadClientSessionContext } from "../../../lib/fm-master-flow";
import { createVerificationRecord } from "../../../lib/fmkb-verification";
import { getSessionUser } from "../../../lib/supabase";

type DossierStudioTab = "preview" | "edit" | "founder-example";

export default function AppDossierPage() {
  const [activeTab, setActiveTab] = useState<DossierStudioTab>("preview");
  const [userDossier, setUserDossier] = useState<CharacterDossierData | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  // Quick-add form states
  const [newTlYear, setNewTlYear] = useState("");
  const [newTlTitle, setNewTlTitle] = useState("");
  const [newTlBody, setNewTlBody] = useState("");
  const [newTlTone, setNewTlTone] = useState<DossierTimelineItem["tone"]>("gold");

  const [newPwLabel, setNewPwLabel] = useState("");
  const [newPwValue, setNewPwValue] = useState("");
  const [newPwSub, setNewPwSub] = useState("");

  const [newRefName, setNewRefName] = useState("");
  const [newRefRole, setNewRefRole] = useState("");
  const [newRefNote, setNewRefNote] = useState("");
  const [newRefAccent, setNewRefAccent] = useState<DossierReferenceCard["accent"]>("green");

  useEffect(() => {
    let active = true;

    async function hydrate() {
      const saved = loadUserDossierDraft();
      if (saved) {
        if (active) setUserDossier(saved);
        return;
      }

      const sessionCtx = loadClientSessionContext();
      const authUser = await getSessionUser().catch(() => null);
      const emailName = authUser?.email?.split("@")[0]?.trim() || "FM Member";
      const displayName =
        emailName.charAt(0).toUpperCase() + emailName.slice(1).replace(/[._-]+/g, " ");

      const initialVerification = createVerificationRecord({
        userId: authUser?.id ?? sessionCtx.userId,
        sessionId: `dossier-init-${Date.now()}`,
        verificationLevel: "timestamp",
        integrityStatus: "verified",
        integrityHash: `SHA256-DOSSIER-${sessionCtx.cleanCheckinStreak}D-${sessionCtx.fmScore}`,
        moduleName: "Proof of Character Dossier",
        assignment: "Member Character Dossier Snapshot",
        status: "verified",
      });

      const built = buildCharacterDossierFromUserData({
        displayName,
        sessionContext: sessionCtx,
        verificationRecords: [initialVerification],
        contactLine: authUser?.email
          ? `${displayName} · ${authUser.email} · felonsmelon.com`
          : `${displayName} · Felon's Melon Member`,
      });

      if (active) {
        setUserDossier(built);
      }
    }

    void hydrate();

    return () => {
      active = false;
    };
  }, []);

  const displayedDossier =
    activeTab === "founder-example"
      ? FOUNDER_EXAMPLE_DOSSIER
      : userDossier ?? FOUNDER_EXAMPLE_DOSSIER;

  function patchDossier(patch: Partial<CharacterDossierData>) {
    if (!userDossier) return;
    const next = { ...userDossier, ...patch };
    setUserDossier(next);
    saveUserDossierDraft(next);
    setSavedNotice("Saved to local dossier draft.");
    setTimeout(() => setSavedNotice(null), 2000);
  }

  function handleAddTimelineItem(event: React.FormEvent) {
    event.preventDefault();
    if (!userDossier || !newTlYear.trim() || !newTlTitle.trim() || !newTlBody.trim()) return;
    const item: DossierTimelineItem = {
      id: `tl-${Date.now()}`,
      year: newTlYear.trim(),
      title: newTlTitle.trim(),
      body: newTlBody.trim(),
      tone: newTlTone,
    };
    patchDossier({ timeline: [...userDossier.timeline, item] });
    setNewTlYear("");
    setNewTlTitle("");
    setNewTlBody("");
  }

  function handleAddProofCard(event: React.FormEvent) {
    event.preventDefault();
    if (!userDossier || !newPwLabel.trim() || !newPwValue.trim()) return;
    const card: DossierProofCard = {
      id: `pw-${Date.now()}`,
      label: newPwLabel.trim(),
      value: newPwValue.trim(),
      sub: newPwSub.trim() || "Member-documented work",
    };
    patchDossier({ proofOfWork: [...userDossier.proofOfWork, card] });
    setNewPwLabel("");
    setNewPwValue("");
    setNewPwSub("");
  }

  function handleAddReference(event: React.FormEvent) {
    event.preventDefault();
    if (!userDossier || !newRefName.trim() || !newRefRole.trim() || !newRefNote.trim()) return;
    const ref: DossierReferenceCard = {
      id: `ref-${Date.now()}`,
      name: newRefName.trim(),
      role: newRefRole.trim(),
      note: newRefNote.trim(),
      accent: newRefAccent,
    };
    patchDossier({ references: [...userDossier.references, ref] });
    setNewRefName("");
    setNewRefRole("");
    setNewRefNote("");
  }

  function handleDownloadStandaloneHtml() {
    const html = exportCharacterDossierHtml(displayedDossier);
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const slug = `${displayedDossier.firstNameLine}-${displayedDossier.lastNameLine}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    link.href = url;
    link.download = `${slug || "felons-melon"}-proof-of-character.html`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  function handlePrintPdf() {
    if (activeTab === "edit") {
      setActiveTab("preview");
      setTimeout(() => window.print(), 150);
      return;
    }
    window.print();
  }

  return (
    <div className="min-h-screen bg-[#060606] text-[#f2ede4]">
      {/* Sticky Studio Control Bar (Hidden on Print) */}
      <header className="fm-dossier-no-print sticky top-0 z-40 border-b border-[#1e2e1e] bg-[#070b07]/95 px-4 py-3 font-mono backdrop-blur-md sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/app/dashboard"
              className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-[#9aab9a] transition hover:border-white/35 hover:text-white"
            >
              ← Dashboard
            </Link>

            <div className="flex items-center rounded-lg border border-[#1e2e1e] bg-[#0b110b] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setActiveTab("preview")}
                className={`rounded-md px-3 py-1.5 font-bold uppercase tracking-wider transition ${
                  activeTab === "preview"
                    ? "bg-[#00FF41] text-[#050805]"
                    : "text-[#9aab9a] hover:text-white"
                }`}
              >
                My Dossier
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("edit")}
                className={`rounded-md px-3 py-1.5 font-bold uppercase tracking-wider transition ${
                  activeTab === "edit"
                    ? "bg-[#00FF41] text-[#050805]"
                    : "text-[#9aab9a] hover:text-white"
                }`}
              >
                Edit Content
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("founder-example")}
                className={`rounded-md px-3 py-1.5 font-bold uppercase tracking-wider transition ${
                  activeTab === "founder-example"
                    ? "bg-[#c9a84c] text-[#050805]"
                    : "text-[#c9a84c] hover:bg-[#c9a84c]/15"
                }`}
              >
                Founder Example
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {savedNotice && (
              <span className="text-[11px] text-[#00FF41]">{savedNotice}</span>
            )}
            <button
              type="button"
              onClick={handleDownloadStandaloneHtml}
              className="rounded-lg border border-[#00FF41]/40 bg-[#00FF41]/10 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-[#00FF41] transition hover:bg-[#00FF41]/20"
            >
              Download HTML
            </button>
            <button
              type="button"
              onClick={handlePrintPdf}
              className="rounded-lg bg-[#00FF41] px-3.5 py-1.5 text-xs font-black uppercase tracking-wider text-[#050805] transition hover:brightness-110"
            >
              Print / Save PDF
            </button>
          </div>
        </div>
      </header>

      {/* Edit Mode Drawer */}
      {activeTab === "edit" && userDossier ? (
        <main className="mx-auto max-w-4xl space-y-6 px-4 py-8 font-mono sm:px-6">
          <div className="rounded-2xl border border-[#1e2e1e] bg-[#0d140d] p-6">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#00FF41]">
              Proof of Character Dossier Editor · INV-CITE-OR-REFUSE
            </p>
            <h1 className="mt-2 font-sans text-2xl font-black text-white">
              Build your editorial proof dossier from your own real facts.
            </h1>
            <p className="mt-1 font-sans text-sm text-[#9aab9a]">
              Nothing here is invented. Edit your headline, add timeline chapters (Red = setback,
              Gold = turning point/work, Green = breakthrough), proof-of-work cards, and character
              references. Switch to <strong>My Dossier</strong> or{" "}
              <strong>Founder Example</strong> anytime to preview.
            </p>
          </div>

          {/* 1. Identity & Opening Quote */}
          <section className="space-y-4 rounded-2xl border border-[#1e2e1e] bg-[#0d140d] p-6">
            <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-[#c9a84c]">
              1. Identity &amp; Opening Statement
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block text-xs text-[#9aab9a]">
                First / Middle Name (Hero Line 1)
                <input
                  type="text"
                  value={userDossier.firstNameLine}
                  onChange={(e) => patchDossier({ firstNameLine: e.currentTarget.value })}
                  className="mt-1.5 w-full rounded-lg border border-[#1e2e1e] bg-[#060906] px-3 py-2 font-sans text-sm text-white focus:border-[#00FF41] focus:outline-none"
                />
              </label>
              <label className="block text-xs text-[#9aab9a]">
                Last Name (Hero Green Line 2)
                <input
                  type="text"
                  value={userDossier.lastNameLine}
                  onChange={(e) => patchDossier({ lastNameLine: e.currentTarget.value })}
                  className="mt-1.5 w-full rounded-lg border border-[#1e2e1e] bg-[#060906] px-3 py-2 font-sans text-sm text-white focus:border-[#00FF41] focus:outline-none"
                />
              </label>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block text-xs text-[#9aab9a]">
                Hero Tagline (Italic Serif)
                <input
                  type="text"
                  value={userDossier.tagline}
                  onChange={(e) => patchDossier({ tagline: e.currentTarget.value })}
                  className="mt-1.5 w-full rounded-lg border border-[#1e2e1e] bg-[#060906] px-3 py-2 font-sans text-sm text-white focus:border-[#00FF41] focus:outline-none"
                />
              </label>
              <label className="block text-xs text-[#9aab9a]">
                Date &amp; Location Stamp
                <input
                  type="text"
                  value={userDossier.locationDateLabel}
                  onChange={(e) => patchDossier({ locationDateLabel: e.currentTarget.value })}
                  className="mt-1.5 w-full rounded-lg border border-[#1e2e1e] bg-[#060906] px-3 py-2 font-sans text-sm text-white focus:border-[#00FF41] focus:outline-none"
                />
              </label>
            </div>
            <label className="block text-xs text-[#9aab9a]">
              Opening Statement Pull-Quote
              <textarea
                rows={4}
                value={userDossier.openingStatement}
                onChange={(e) => patchDossier({ openingStatement: e.currentTarget.value })}
                className="mt-1.5 w-full rounded-lg border border-[#1e2e1e] bg-[#060906] px-3 py-2 font-sans text-sm text-white focus:border-[#00FF41] focus:outline-none"
              />
            </label>
          </section>

          {/* 2. Character Profile & Employer Narrative */}
          <section className="space-y-4 rounded-2xl border border-[#1e2e1e] bg-[#0d140d] p-6">
            <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-[#c9a84c]">
              2. Character Profile &amp; Employer Narrative
            </h2>
            <label className="block text-xs text-[#9aab9a]">
              Character Profile (Separate paragraphs with a blank line)
              <textarea
                rows={5}
                value={userDossier.characterProfileParagraphs.join("\n\n")}
                onChange={(e) =>
                  patchDossier({
                    characterProfileParagraphs: e.currentTarget.value
                      .split(/\n\s*\n/)
                      .map((p) => p.trim())
                      .filter(Boolean),
                  })
                }
                className="mt-1.5 w-full rounded-lg border border-[#1e2e1e] bg-[#060906] px-3 py-2 font-sans text-sm text-white focus:border-[#00FF41] focus:outline-none"
              />
            </label>
            <label className="block text-xs text-[#9aab9a]">
              Employer Narrative — &ldquo;What You&apos;re Actually Getting&rdquo; (Separate paragraphs with a blank line)
              <textarea
                rows={5}
                value={userDossier.employerNarrativeParagraphs.join("\n\n")}
                onChange={(e) =>
                  patchDossier({
                    employerNarrativeParagraphs: e.currentTarget.value
                      .split(/\n\s*\n/)
                      .map((p) => p.trim())
                      .filter(Boolean),
                  })
                }
                className="mt-1.5 w-full rounded-lg border border-[#1e2e1e] bg-[#060906] px-3 py-2 font-sans text-sm text-white focus:border-[#00FF41] focus:outline-none"
              />
            </label>
          </section>

          {/* 3. Life Timeline Builder */}
          <section className="space-y-4 rounded-2xl border border-[#1e2e1e] bg-[#0d140d] p-6">
            <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-[#c9a84c]">
              3. Life Timeline Entries ({userDossier.timeline.length})
            </h2>
            {userDossier.timeline.length > 0 && (
              <div className="space-y-2">
                {userDossier.timeline.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start justify-between gap-3 rounded-lg border border-[#1e2e1e] bg-[#070b07] p-3"
                  >
                    <div className="font-sans">
                      <p className="font-mono text-[11px] uppercase text-[#00FF41]">
                        {item.year} · [{item.tone.toUpperCase()}]
                      </p>
                      <p className="text-sm font-bold text-white">{item.title}</p>
                      <p className="mt-0.5 text-xs text-[#9aab9a]">{item.body}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        patchDossier({
                          timeline: userDossier.timeline.filter((x) => x.id !== item.id),
                        })
                      }
                      className="text-xs text-red-400 hover:text-red-300"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={handleAddTimelineItem} className="space-y-3 border-t border-[#1a261a] pt-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <input
                  type="text"
                  placeholder="Year / Range (e.g. 2022–2025)"
                  value={newTlYear}
                  onChange={(e) => setNewTlYear(e.currentTarget.value)}
                  className="rounded-lg border border-[#1e2e1e] bg-[#060906] px-3 py-2 font-sans text-xs text-white"
                />
                <input
                  type="text"
                  placeholder="Chapter Title"
                  value={newTlTitle}
                  onChange={(e) => setNewTlTitle(e.currentTarget.value)}
                  className="rounded-lg border border-[#1e2e1e] bg-[#060906] px-3 py-2 font-sans text-xs text-white"
                />
                <select
                  value={newTlTone}
                  onChange={(e) => setNewTlTone(e.currentTarget.value as DossierTimelineItem["tone"])}
                  className="rounded-lg border border-[#1e2e1e] bg-[#060906] px-3 py-2 text-xs text-white"
                >
                  <option value="red">Red — Setback / System</option>
                  <option value="gold">Gold — Turning Point / Work</option>
                  <option value="green">Green — Breakthrough / Present</option>
                </select>
              </div>
              <textarea
                rows={3}
                placeholder="What actually happened — concise, honest facts..."
                value={newTlBody}
                onChange={(e) => setNewTlBody(e.currentTarget.value)}
                className="w-full rounded-lg border border-[#1e2e1e] bg-[#060906] px-3 py-2 font-sans text-xs text-white"
              />
              <button
                type="submit"
                className="rounded-lg border border-[#00FF41]/50 bg-[#00FF41]/15 px-4 py-2 text-xs font-bold uppercase text-[#00FF41] hover:bg-[#00FF41]/25"
              >
                + Add Timeline Chapter
              </button>
            </form>
          </section>

          {/* 4. Proof of Work Cards */}
          <section className="space-y-4 rounded-2xl border border-[#1e2e1e] bg-[#0d140d] p-6">
            <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-[#c9a84c]">
              4. Documented Proof of Work ({userDossier.proofOfWork.length})
            </h2>
            {userDossier.proofOfWork.length > 0 && (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {userDossier.proofOfWork.map((card) => (
                  <div
                    key={card.id}
                    className="flex items-start justify-between gap-2 rounded-lg border border-[#1e2e1e] bg-[#070b07] p-3"
                  >
                    <div className="font-sans">
                      <p className="font-mono text-[10px] uppercase text-[#7a8a7a]">{card.label}</p>
                      <p className="text-sm font-bold text-white">{card.value}</p>
                      <p className="text-xs text-[#9aab9a]">{card.sub}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        patchDossier({
                          proofOfWork: userDossier.proofOfWork.filter((x) => x.id !== card.id),
                        })
                      }
                      className="text-xs text-red-400 hover:text-red-300"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={handleAddProofCard} className="grid grid-cols-1 gap-3 border-t border-[#1a261a] pt-4 sm:grid-cols-3">
              <input
                type="text"
                placeholder="Category (e.g. Certification)"
                value={newPwLabel}
                onChange={(e) => setNewPwLabel(e.currentTarget.value)}
                className="rounded-lg border border-[#1e2e1e] bg-[#060906] px-3 py-2 font-sans text-xs text-white"
              />
              <input
                type="text"
                placeholder="Headline (e.g. OSHA-30 & Forklift)"
                value={newPwValue}
                onChange={(e) => setNewPwValue(e.currentTarget.value)}
                className="rounded-lg border border-[#1e2e1e] bg-[#060906] px-3 py-2 font-sans text-xs text-white"
              />
              <input
                type="text"
                placeholder="Detail (e.g. Completed May 2026)"
                value={newPwSub}
                onChange={(e) => setNewPwSub(e.currentTarget.value)}
                className="rounded-lg border border-[#1e2e1e] bg-[#060906] px-3 py-2 font-sans text-xs text-white"
              />
              <div className="sm:col-span-3">
                <button
                  type="submit"
                  className="rounded-lg border border-[#00FF41]/50 bg-[#00FF41]/15 px-4 py-2 text-xs font-bold uppercase text-[#00FF41] hover:bg-[#00FF41]/25"
                >
                  + Add Proof Card
                </button>
              </div>
            </form>
          </section>

          {/* 5. Character References */}
          <section className="space-y-4 rounded-2xl border border-[#1e2e1e] bg-[#0d140d] p-6">
            <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-[#c9a84c]">
              5. Character References ({userDossier.references.length})
            </h2>
            {userDossier.references.length > 0 && (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {userDossier.references.map((ref) => (
                  <div
                    key={ref.id}
                    className="flex items-start justify-between gap-2 rounded-lg border border-[#1e2e1e] bg-[#070b07] p-3"
                  >
                    <div className="font-sans">
                      <p className="text-sm font-bold text-white">{ref.name}</p>
                      <p className="font-mono text-[10px] uppercase text-[#00FF41]">{ref.role}</p>
                      <p className="mt-1 text-xs text-[#9aab9a]">{ref.note}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        patchDossier({
                          references: userDossier.references.filter((x) => x.id !== ref.id),
                        })
                      }
                      className="text-xs text-red-400 hover:text-red-300"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={handleAddReference} className="space-y-3 border-t border-[#1a261a] pt-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <input
                  type="text"
                  placeholder="Reference Name"
                  value={newRefName}
                  onChange={(e) => setNewRefName(e.currentTarget.value)}
                  className="rounded-lg border border-[#1e2e1e] bg-[#060906] px-3 py-2 font-sans text-xs text-white"
                />
                <input
                  type="text"
                  placeholder="Role / Title (e.g. Former Supervisor)"
                  value={newRefRole}
                  onChange={(e) => setNewRefRole(e.currentTarget.value)}
                  className="rounded-lg border border-[#1e2e1e] bg-[#060906] px-3 py-2 font-sans text-xs text-white"
                />
                <select
                  value={newRefAccent}
                  onChange={(e) =>
                    setNewRefAccent(e.currentTarget.value as DossierReferenceCard["accent"])
                  }
                  className="rounded-lg border border-[#1e2e1e] bg-[#060906] px-3 py-2 text-xs text-white"
                >
                  <option value="green">Green Accent — Supervisor / Direct Witness</option>
                  <option value="gold">Gold Accent — Clinical / Caseworker</option>
                </select>
              </div>
              <textarea
                rows={2}
                placeholder="What they witnessed and can vouch for..."
                value={newRefNote}
                onChange={(e) => setNewRefNote(e.currentTarget.value)}
                className="w-full rounded-lg border border-[#1e2e1e] bg-[#060906] px-3 py-2 font-sans text-xs text-white"
              />
              <button
                type="submit"
                className="rounded-lg border border-[#00FF41]/50 bg-[#00FF41]/15 px-4 py-2 text-xs font-bold uppercase text-[#00FF41] hover:bg-[#00FF41]/25"
              >
                + Add Reference
              </button>
            </form>
          </section>
        </main>
      ) : (
        <CharacterDossierView
          dossier={displayedDossier}
          isFounderPreview={activeTab === "founder-example"}
        />
      )}
    </div>
  );
}
