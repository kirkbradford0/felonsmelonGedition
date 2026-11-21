"use client";

import PartnersShareCard from "../../../components/partners/PartnersShareCard";
import PartnersSectionCard from "../../../components/partners/PartnersSectionCard";
import {
  buildLoveLanguagesModule,
  getLoveLanguageLabel,
  loadPartnersData,
  savePartnersData,
} from "../../../lib/partners-storage";
import type { LoveLanguage, PartnersData } from "../../../types/partners";
import Link from "next/link";
import { useEffect, useState } from "react";

const QUESTIONS = [
  "What feels most meaningful when someone cares for you?",
  "When stress is high, what helps you feel connected fastest?",
  "What kind of effort do you notice most?",
  "What makes care feel most real to you?",
  "What do you miss most when connection feels low?",
];

const OPTIONS: LoveLanguage[] = ["words", "time", "gifts", "acts", "touch"];

export default function LoveLanguagesPage() {
  const [data, setData] = useState<PartnersData | null>(null);

  useEffect(() => {
    setData(loadPartnersData());
  }, []);

  if (!data) {
    return (
      <main className="min-h-screen bg-black px-6 py-10 text-white">
        <div className="mx-auto max-w-4xl rounded-3xl border border-white/10 bg-[#111111] p-6">
          Loading love languages module...
        </div>
      </main>
    );
  }

  const module = data.loveLanguages;

  const updateAnswers = (index: number, value: LoveLanguage) => {
    const nextAnswers = [...module.answers];
    nextAnswers[index] = value;
    const nextData = {
      ...data,
      loveLanguages: {
        ...module,
        answers: nextAnswers,
      },
    };
    setData(nextData);
    savePartnersData(nextData);
  };

  const updateField = (key: "showCare" | "receiveCare" | "mismatchNotes", value: string) => {
    const nextData = {
      ...data,
      loveLanguages: {
        ...module,
        [key]: value,
      },
    };
    setData(nextData);
    savePartnersData(nextData);
  };

  const completeModule = () => {
    const nextModule = buildLoveLanguagesModule({
      answers: module.answers.filter(Boolean),
      showCare: module.showCare,
      receiveCare: module.receiveCare,
      mismatchNotes: module.mismatchNotes,
    });
    const nextData = {
      ...data,
      loveLanguages: nextModule,
    };
    setData(nextData);
    savePartnersData(nextData);
  };

  return (
    <main className="min-h-screen bg-black px-6 py-10 text-white">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
        <PartnersSectionCard
          description="Do you know yours? Your partner's? This module gives you shared language for care without making it cheesy."
          title="Love Languages"
        >
          <div className="space-y-6">
            {QUESTIONS.map((question, index) => (
              <div key={question} className="rounded-2xl border border-white/10 bg-black/40 p-4">
                <p className="text-sm font-semibold text-white">{question}</p>
                <div className="mt-3 grid gap-3 md:grid-cols-2">
                  {OPTIONS.map((option) => {
                    const selected = module.answers[index] === option;
                    return (
                      <button
                        key={`${question}-${option}`}
                        className={`rounded-xl border px-4 py-3 text-left text-sm transition ${
                          selected
                            ? "border-[#00ff41] bg-[#181c22] text-white"
                            : "border-white/10 bg-black text-white/75"
                        }`}
                        onClick={() => updateAnswers(index, option)}
                        type="button"
                      >
                        {getLoveLanguageLabel(option)}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            <label className="block">
              <span className="text-sm font-semibold text-white">How I usually show care</span>
              <textarea
                className="mt-2 w-full rounded-2xl border border-white/10 bg-black px-4 py-3 text-white outline-none focus:border-[#00ff41]"
                onChange={(event) => updateField("showCare", event.currentTarget.value)}
                rows={3}
                value={module.showCare}
              />
            </label>
            <label className="block">
              <span className="text-sm font-semibold text-white">What helps me feel loved</span>
              <textarea
                className="mt-2 w-full rounded-2xl border border-white/10 bg-black px-4 py-3 text-white outline-none focus:border-[#00ff41]"
                onChange={(event) => updateField("receiveCare", event.currentTarget.value)}
                rows={3}
                value={module.receiveCare}
              />
            </label>
            <label className="block">
              <span className="text-sm font-semibold text-white">Where mismatch causes hurt</span>
              <textarea
                className="mt-2 w-full rounded-2xl border border-white/10 bg-black px-4 py-3 text-white outline-none focus:border-[#00ff41]"
                onChange={(event) => updateField("mismatchNotes", event.currentTarget.value)}
                rows={3}
                value={module.mismatchNotes}
              />
            </label>
          </div>
        </PartnersSectionCard>

        <PartnersSectionCard title="Share Summary">
          <PartnersShareCard card={module.shareCard} />
        </PartnersSectionCard>

        <div className="flex flex-wrap gap-4">
          <button
            className="rounded-2xl bg-[#00ff41] px-6 py-4 text-base font-semibold text-black"
            onClick={completeModule}
            type="button"
          >
            Build Share Summary
          </button>
          <Link
            className="rounded-2xl border border-white/10 px-6 py-4 text-base font-semibold text-white"
            href="/partners/dashboard"
          >
            Back to Dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}
