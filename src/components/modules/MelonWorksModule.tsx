"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

type DomainKey = "work" | "housing" | "family";

type CbiRep = {
  feeling: string;
  newFeeling: string;
  newScore: number;
  reframe: string;
  score: number;
  situation: string;
  thought: string;
};

type MelonWorksModuleProps = {
  onBackToDashboard?: () => void;
  onComplete?: (event: {
    averageDrop: number;
    completedAt: string;
    reps: CbiRep[];
  }) => void;
};

const STAGES = [
  "Hook",
  "Perception",
  "The dog",
  "CBI",
  "Example",
  "Their world",
  "Five reps",
  "Complete",
] as const;

const LEET_TEXT =
  "Y0ur br41n d035 n0t r34d 3v3ry l3tt3r. 1t gu3ss3s fr0m p4tt3rn5.";
const LEET_TRANSLATION =
  "Your brain does not read every letter. It guesses from patterns.";

const dogWorlds = [
  {
    title: "Person one",
    reality: "They were bitten before. The dog means danger.",
  },
  {
    title: "Person two",
    reality: "They grew up with dogs. The dog means comfort.",
  },
  {
    title: "Person three",
    reality: "They deliver packages. The dog means uncertainty.",
  },
] as const;

const cbiMoves = [
  {
    title: "Catch it",
    body: "Name the situation and the thought that showed up first.",
  },
  {
    title: "Balance it",
    body: "Look for what else could be true without pretending it is easy.",
  },
  {
    title: "Intend it",
    body: "Pick the next move that keeps you in control of your record.",
  },
] as const;

const dogExample: CbiRep = {
  feeling: "Alert",
  newFeeling: "Careful",
  newScore: 4,
  reframe:
    "That dog may be loud without being dangerous. I can create space and watch the owner before I decide.",
  score: 8,
  situation: "A dog starts barking when I walk past a fence.",
  thought: "That dog is going to get loose and hurt me.",
};

const domainExamples: Record<DomainKey, CbiRep & { label: string }> = {
  family: {
    feeling: "Angry",
    label: "Family",
    newFeeling: "Steady",
    newScore: 4,
    reframe:
      "They may be watching for consistency because trust was damaged. I can answer with one clear action instead of arguing my whole life.",
    score: 8,
    situation: "A family member says they are not sure they can trust me yet.",
    thought: "They will never see me differently.",
  },
  housing: {
    feeling: "Defeated",
    label: "Housing",
    newFeeling: "Prepared",
    newScore: 5,
    reframe:
      "This application may be hard, but I can bring proof, references, and a clean explanation before I assume the answer.",
    score: 9,
    situation: "A rental application asks about background history.",
    thought: "There is no point. They are going to reject me.",
  },
  work: {
    feeling: "Anxious",
    label: "Work",
    newFeeling: "Ready",
    newScore: 4,
    reframe:
      "This question matters, but I can answer briefly, own what is true, and redirect to proof of who I am now.",
    score: 8,
    situation: "An interviewer asks about my background.",
    thought: "This is over. They are only going to see my record.",
  },
};

const emptyRep: CbiRep = {
  feeling: "",
  newFeeling: "",
  newScore: 4,
  reframe: "",
  score: 8,
  situation: "",
  thought: "",
};

function scoreDrop(rep: CbiRep) {
  return Math.max(rep.score - rep.newScore, 0);
}

function getAverageDrop(reps: CbiRep[]) {
  if (!reps.length) {
    return 0;
  }

  const total = reps.reduce((sum, rep) => sum + scoreDrop(rep), 0);
  return Math.round((total / reps.length) * 10) / 10;
}

function CbiTable({ rep }: { rep: CbiRep }) {
  const rows = [
    ["Situation", rep.situation],
    ["Thought", rep.thought],
    ["Feeling", `${rep.feeling} ${rep.score}/10`.trim()],
    ["Reframe", rep.reframe],
    ["New feeling", `${rep.newFeeling} ${rep.newScore}/10`.trim()],
  ] as const;

  return (
    <div className="overflow-hidden rounded border border-[var(--fm-border)]">
      {rows.map(([label, value]) => (
        <div
          className="grid gap-2 border-b border-[var(--fm-border)] bg-black/25 p-4 last:border-b-0 sm:grid-cols-[140px_1fr]"
          key={label}
        >
          <p className="font-[var(--font-fm-mono)] text-[10px] uppercase tracking-[0.14em] text-[var(--fm-muted)]">
            {label}
          </p>
          <p className="text-sm leading-6 text-[var(--fm-cream)]">{value}</p>
        </div>
      ))}
    </div>
  );
}

function Field({
  label,
  onChange,
  placeholder,
  value,
}: {
  label: string;
  onChange: (value: string) => void;
  placeholder: string;
  value: string;
}) {
  return (
    <label className="block">
      <span className="font-[var(--font-fm-mono)] text-[10px] uppercase tracking-[0.14em] text-[var(--fm-muted)]">
        {label}
      </span>
      <textarea
        className="fm-input mt-2 min-h-20 w-full rounded px-3 py-3 text-sm leading-6 outline-none"
        onChange={(event) => onChange(event.currentTarget.value)}
        placeholder={placeholder}
        value={value}
      />
    </label>
  );
}

function ScoreInput({
  label,
  onChange,
  value,
}: {
  label: string;
  onChange: (value: number) => void;
  value: number;
}) {
  return (
    <label className="block">
      <span className="font-[var(--font-fm-mono)] text-[10px] uppercase tracking-[0.14em] text-[var(--fm-muted)]">
        {label}
      </span>
      <div className="mt-2 flex items-center gap-3">
        <input
          className="w-full accent-[var(--fm-melon)]"
          max={10}
          min={0}
          onChange={(event) => onChange(Number(event.currentTarget.value))}
          type="range"
          value={value}
        />
        <span className="w-12 rounded border border-[var(--fm-border)] bg-black/30 px-2 py-1 text-center font-[var(--font-fm-mono)] text-xs text-[var(--fm-cream)]">
          {value}/10
        </span>
      </div>
    </label>
  );
}

export default function MelonWorksModule({
  onBackToDashboard,
  onComplete,
}: MelonWorksModuleProps) {
  const router = useRouter();
  const [stage, setStage] = useState(0);
  const [translationVisible, setTranslationVisible] = useState(false);
  const [selectedDomain, setSelectedDomain] = useState<DomainKey>("work");
  const [currentRep, setCurrentRep] = useState<CbiRep>(emptyRep);
  const [completedReps, setCompletedReps] = useState<CbiRep[]>([]);
  const [eventLogged, setEventLogged] = useState(false);
  const activeExample = domainExamples[selectedDomain];
  const repNumber = Math.min(completedReps.length + 1, 5);
  const canSaveRep = Boolean(
    currentRep.situation.trim() &&
      currentRep.thought.trim() &&
      currentRep.feeling.trim() &&
      currentRep.reframe.trim() &&
      currentRep.newFeeling.trim(),
  );
  const averageDrop = useMemo(() => getAverageDrop(completedReps), [completedReps]);

  const goNext = () => setStage((value) => Math.min(value + 1, STAGES.length - 1));
  const goBack = () => setStage((value) => Math.max(value - 1, 0));

  const saveRep = () => {
    if (!canSaveRep || completedReps.length >= 5) {
      return;
    }

    const nextReps = [...completedReps, currentRep];
    setCompletedReps(nextReps);
    setCurrentRep(emptyRep);

    if (nextReps.length === 5) {
      const event = {
        averageDrop: getAverageDrop(nextReps),
        completedAt: new Date().toISOString(),
        reps: nextReps,
      };
      setEventLogged(true);
      onComplete?.(event);
      setStage(7);
    }
  };

  const runAgain = () => {
    setStage(0);
    setTranslationVisible(false);
    setCurrentRep(emptyRep);
    setCompletedReps([]);
    setEventLogged(false);
  };

  const handleBackToDashboard = () => {
    if (onBackToDashboard) {
      onBackToDashboard();
      return;
    }

    router.push("/dashboard");
  };

  return (
    <main className="min-h-screen bg-[var(--fm-bg)] px-5 py-8 text-[var(--fm-body)]">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-5">
        <header className="rounded border border-[var(--fm-border)] bg-[var(--fm-surface)] p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="fm-kicker">Melon Works</p>
              <h1 className="mt-3 text-3xl font-semibold leading-tight text-[var(--fm-cream)]">
                See the thought. Change the move.
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-7 text-[var(--fm-muted)]">
                A clean Sparky-guided module for catching a first read,
                balancing it, and choosing the next useful action.
              </p>
            </div>
            <div className="rounded border border-[var(--fm-border)] bg-black/25 px-3 py-2 font-[var(--font-fm-mono)] text-xs uppercase tracking-[0.12em] text-[var(--fm-muted)]">
              {stage + 1} / {STAGES.length}
            </div>
          </div>

          <div className="mt-5 h-1 overflow-hidden rounded bg-[var(--fm-surface-soft)]">
            <div
              className="h-full rounded bg-[var(--fm-melon)] transition-[width] duration-300"
              style={{ width: `${((stage + 1) / STAGES.length) * 100}%` }}
            />
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {STAGES.map((label, index) => (
              <span
                className={`rounded border px-2 py-1 font-[var(--font-fm-mono)] text-[10px] uppercase tracking-[0.12em] ${
                  index === stage
                    ? "border-[var(--fm-border-accent)] text-[var(--fm-melon)]"
                    : "border-[var(--fm-border)] text-[var(--fm-muted)]"
                }`}
                key={label}
              >
                {label}
              </span>
            ))}
          </div>
        </header>

        <section className="rounded border border-[var(--fm-border)] bg-[var(--fm-surface)] p-5 sm:p-7">
          {stage === 0 ? (
            <div>
              <p className="fm-kicker">Stage 1</p>
              <h2 className="mt-3 text-2xl font-semibold text-[var(--fm-cream)]">
                Read this first.
              </h2>
              <div className="mt-6 rounded border border-[var(--fm-border-accent)] bg-black/35 p-5 font-[var(--font-fm-mono)] text-lg leading-8 text-[var(--fm-melon)]">
                {LEET_TEXT}
              </div>
              <button
                className="fm-button-primary mt-5 rounded px-5 py-3 text-sm font-semibold uppercase"
                onClick={() => setTranslationVisible(true)}
                type="button"
              >
                I read it.
              </button>
              {translationVisible ? (
                <div className="mt-5 rounded border border-[var(--fm-border)] bg-black/25 p-4">
                  <p className="text-sm leading-7 text-[var(--fm-cream)]">
                    {LEET_TRANSLATION}
                  </p>
                  <p className="mt-3 text-sm leading-7 text-[var(--fm-muted)]">
                    That is the point. Your brain filled in gaps from pattern and
                    history. This module teaches you to slow that first read down.
                  </p>
                </div>
              ) : null}
            </div>
          ) : null}

          {stage === 1 ? (
            <div>
              <p className="fm-kicker">Stage 2</p>
              <h2 className="mt-3 text-2xl font-semibold text-[var(--fm-cream)]">
                How perception works.
              </h2>
              <div className="mt-5 grid gap-4 text-sm leading-7 text-[var(--fm-muted)]">
                <p>
                  Your brain does not wait for perfect information. It guesses
                  from memory, pressure, past outcomes, and what it thinks will
                  keep you safe.
                </p>
                <p>
                  A trigger is not weakness. It is data. The work is learning how
                  to read the data without letting the first guess drive the whole
                  situation.
                </p>
              </div>
            </div>
          ) : null}

          {stage === 2 ? (
            <div>
              <p className="fm-kicker">Stage 3</p>
              <h2 className="mt-3 text-2xl font-semibold text-[var(--fm-cream)]">
                The dog.
              </h2>
              <p className="mt-4 text-sm leading-7 text-[var(--fm-muted)]">
                Same dog. Same sidewalk. Three different realities.
              </p>
              <div className="mt-6 grid gap-3 sm:grid-cols-3">
                {dogWorlds.map((item) => (
                  <article
                    className="rounded border border-[var(--fm-border)] bg-black/25 p-4"
                    key={item.title}
                  >
                    <p className="font-[var(--font-fm-mono)] text-[10px] uppercase tracking-[0.14em] text-[var(--fm-gold-light)]">
                      {item.title}
                    </p>
                    <p className="mt-3 text-sm leading-6 text-[var(--fm-cream)]">
                      {item.reality}
                    </p>
                  </article>
                ))}
              </div>
            </div>
          ) : null}

          {stage === 3 ? (
            <div>
              <p className="fm-kicker">Stage 4</p>
              <h2 className="mt-3 text-2xl font-semibold text-[var(--fm-cream)]">
                CBI in three moves.
              </h2>
              <div className="mt-6 grid gap-3 sm:grid-cols-3">
                {cbiMoves.map((move) => (
                  <article
                    className="rounded border border-[var(--fm-border)] bg-black/25 p-4"
                    key={move.title}
                  >
                    <p className="text-lg font-semibold text-[var(--fm-cream)]">
                      {move.title}
                    </p>
                    <p className="mt-2 text-sm leading-6 text-[var(--fm-muted)]">
                      {move.body}
                    </p>
                  </article>
                ))}
              </div>
            </div>
          ) : null}

          {stage === 4 ? (
            <div>
              <p className="fm-kicker">Stage 5</p>
              <h2 className="mt-3 text-2xl font-semibold text-[var(--fm-cream)]">
                Worked example: the dog.
              </h2>
              <div className="mt-6">
                <CbiTable rep={dogExample} />
              </div>
            </div>
          ) : null}

          {stage === 5 ? (
            <div>
              <p className="fm-kicker">Stage 6</p>
              <h2 className="mt-3 text-2xl font-semibold text-[var(--fm-cream)]">
                Worked example: their world.
              </h2>
              <div className="mt-5 flex flex-wrap gap-2">
                {(Object.keys(domainExamples) as DomainKey[]).map((domain) => (
                  <button
                    className={`rounded border px-4 py-3 text-sm font-semibold uppercase ${
                      selectedDomain === domain
                        ? "border-[var(--fm-melon)] bg-[var(--fm-melon)] text-black"
                        : "border-[var(--fm-border)] text-[var(--fm-cream)]"
                    }`}
                    key={domain}
                    onClick={() => setSelectedDomain(domain)}
                    type="button"
                  >
                    {domainExamples[domain].label}
                  </button>
                ))}
              </div>
              <div className="mt-6">
                <CbiTable rep={activeExample} />
              </div>
            </div>
          ) : null}

          {stage === 6 ? (
            <div>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="fm-kicker">Stage 7</p>
                  <h2 className="mt-3 text-2xl font-semibold text-[var(--fm-cream)]">
                    Five reps with Sparky.
                  </h2>
                  <p className="mt-3 text-sm leading-7 text-[var(--fm-muted)]">
                    Rep {repNumber} of 5. Fill the table. Sparky is looking for a
                    cleaner next move, not a perfect answer.
                  </p>
                </div>
                <span className="rounded border border-[var(--fm-border)] bg-black/25 px-3 py-2 font-[var(--font-fm-mono)] text-xs text-[var(--fm-muted)]">
                  {completedReps.length}/5 saved
                </span>
              </div>

              <div className="mt-6 h-1 overflow-hidden rounded bg-[var(--fm-surface-soft)]">
                <div
                  className="h-full rounded bg-[var(--fm-gold)] transition-[width] duration-300"
                  style={{ width: `${(completedReps.length / 5) * 100}%` }}
                />
              </div>

              <div className="mt-6 grid gap-4">
                <Field
                  label="Situation"
                  onChange={(value) =>
                    setCurrentRep((rep) => ({ ...rep, situation: value }))
                  }
                  placeholder="What happened?"
                  value={currentRep.situation}
                />
                <Field
                  label="First thought"
                  onChange={(value) =>
                    setCurrentRep((rep) => ({ ...rep, thought: value }))
                  }
                  placeholder="What did your brain say first?"
                  value={currentRep.thought}
                />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field
                    label="Feeling"
                    onChange={(value) =>
                      setCurrentRep((rep) => ({ ...rep, feeling: value }))
                    }
                    placeholder="Name the feeling."
                    value={currentRep.feeling}
                  />
                  <ScoreInput
                    label="Intensity before"
                    onChange={(value) =>
                      setCurrentRep((rep) => ({ ...rep, score: value }))
                    }
                    value={currentRep.score}
                  />
                </div>
                <Field
                  label="Balanced reframe"
                  onChange={(value) =>
                    setCurrentRep((rep) => ({ ...rep, reframe: value }))
                  }
                  placeholder="What else could be true?"
                  value={currentRep.reframe}
                />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field
                    label="New feeling"
                    onChange={(value) =>
                      setCurrentRep((rep) => ({ ...rep, newFeeling: value }))
                    }
                    placeholder="How does it feel after the reframe?"
                    value={currentRep.newFeeling}
                  />
                  <ScoreInput
                    label="Intensity after"
                    onChange={(value) =>
                      setCurrentRep((rep) => ({ ...rep, newScore: value }))
                    }
                    value={currentRep.newScore}
                  />
                </div>
              </div>

              <button
                className="fm-button-primary mt-6 rounded px-5 py-3 text-sm font-semibold uppercase disabled:cursor-not-allowed disabled:opacity-40"
                disabled={!canSaveRep}
                onClick={saveRep}
                type="button"
              >
                Save rep
              </button>

              {completedReps.length ? (
                <div className="mt-8 grid gap-3">
                  <p className="font-[var(--font-fm-mono)] text-[10px] uppercase tracking-[0.14em] text-[var(--fm-muted)]">
                    Completed reps
                  </p>
                  {completedReps.map((rep, index) => (
                    <article
                      className="rounded border border-[var(--fm-border)] bg-black/25 p-4"
                      key={`${rep.situation}-${index}`}
                    >
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                        <p className="text-sm font-semibold text-[var(--fm-cream)]">
                          {index + 1}. {rep.situation}
                        </p>
                        <p className="font-[var(--font-fm-mono)] text-xs text-[var(--fm-melon)]">
                          {`${rep.score}/10 -> ${rep.newScore}/10`}
                        </p>
                      </div>
                      <p className="mt-2 text-sm leading-6 text-[var(--fm-muted)]">
                        {rep.reframe}
                      </p>
                    </article>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}

          {stage === 7 ? (
            <div>
              <p className="fm-kicker">Stage 8</p>
              <h2 className="mt-3 text-2xl font-semibold text-[var(--fm-cream)]">
                Module complete.
              </h2>
              <div className="mt-5 rounded border border-[var(--fm-border-accent)] bg-[var(--fm-melon-dim)] p-4">
                <p className="font-[var(--font-fm-mono)] text-[10px] uppercase tracking-[0.14em] text-[var(--fm-melon)]">
                  {eventLogged ? "Proof event logged" : "Proof event ready"}
                </p>
                <p className="mt-2 text-sm leading-7 text-[var(--fm-cream)]">
                  Average intensity drop: {averageDrop}/10 across 5 reps.
                </p>
              </div>
              <div className="mt-6 grid gap-3">
                {completedReps.map((rep, index) => (
                  <article
                    className="rounded border border-[var(--fm-border)] bg-black/25 p-4"
                    key={`${rep.situation}-complete-${index}`}
                  >
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <p className="text-sm font-semibold text-[var(--fm-cream)]">
                        {index + 1}. {rep.situation}
                      </p>
                      <p className="font-[var(--font-fm-mono)] text-xs text-[var(--fm-gold-light)]">
                        {`${rep.score}/10 -> ${rep.newScore}/10`}
                      </p>
                    </div>
                    <p className="mt-2 text-sm leading-6 text-[var(--fm-muted)]">
                      {rep.thought}
                    </p>
                  </article>
                ))}
              </div>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <button
                  className="fm-button-primary rounded px-5 py-3 text-sm font-semibold uppercase"
                  onClick={handleBackToDashboard}
                  type="button"
                >
                  Back to dashboard
                </button>
                <button
                  className="fm-button-secondary rounded px-5 py-3 text-sm font-semibold uppercase"
                  onClick={runAgain}
                  type="button"
                >
                  Run it again
                </button>
              </div>
            </div>
          ) : null}
        </section>

        <footer className="flex flex-col gap-3 sm:flex-row sm:justify-between">
          <button
            className="rounded border border-[var(--fm-border)] px-4 py-3 text-sm font-semibold uppercase text-[var(--fm-muted)] transition hover:border-[var(--fm-border-strong)] hover:text-[var(--fm-cream)] disabled:cursor-not-allowed disabled:opacity-40"
            disabled={stage === 0}
            onClick={goBack}
            type="button"
          >
            Back
          </button>
          {stage < 6 ? (
            <button
              className="fm-button-primary rounded px-5 py-3 text-sm font-semibold uppercase disabled:cursor-not-allowed disabled:opacity-40"
              disabled={stage === 0 && !translationVisible}
              onClick={goNext}
              type="button"
            >
              Continue
            </button>
          ) : null}
        </footer>
      </div>
    </main>
  );
}
