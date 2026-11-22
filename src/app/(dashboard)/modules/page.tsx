import Link from "next/link";
import FMProductShell from "../../../components/fm/FMProductShell";
import { FMMetaPill, FMPanel, FMPanelHeader } from "../../../components/fm/FMProductPrimitives";
import EntranceFlowGate from "../../../components/modules/core/EntranceFlowGate";
import FMWorkLifeSkillsDeck from "../../../components/modules/fm-work/FMWorkLifeSkillsDeck";
import AntigravityFunDeck from "../../../components/dashboard/AntigravityFunDeck";
import ModuleCatalog from "../../../components/modules/registry/ModuleCatalog";
import { MODULE_REGISTRY } from "../../../lib/modules/ModuleRegistry";

const modulePhases = [
  ["A-C", "Launch runway", "Core onboarding, narrative, plan, and first movement."],
  ["D-G", "Stability systems", "Daily structure, proof habits, support, and recovery-safe routines."],
  ["H-M", "Skill climb", "Python, JavaScript, Codex, VS Code, HVAC, and trade lanes."],
] as const;

export default function ModulesPage() {
  return (
    <FMProductShell
      description="A progression dashboard so users feel themselves moving through Felons Melon instead of staring at a loose catalog. Modules unlock as a flight path: core, stability, then skills."
      eyebrow="Modules"
      rightSlot={
        <div className="flex flex-col gap-2 sm:flex-row">
          <Link
            className="inline-flex rounded-md bg-[var(--fm-melon)] px-4 py-3 text-sm font-black text-black"
            href="/progress"
          >
            View progress
          </Link>
          <Link
            className="inline-flex rounded-md border border-[var(--fm-border)] px-4 py-3 text-sm font-semibold text-white"
            href="/proof"
          >
            Open proof
          </Link>
        </div>
      }
      title="Module flight deck"
      planStatus="free"
      referralsCount={0}
    >
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="grid gap-4">
          <FMPanel>
            <FMPanelHeader
              eyebrow="Progression"
              right={<FMMetaPill tone="melon">Official dashboard</FMMetaPill>}
              title="Users should feel forward motion."
              description="The module area now frames the registry as a mission path: finish the launch runway, stabilize the daily system, then climb into skills and employment leverage."
            />
            <div className="grid gap-3 p-4 md:grid-cols-3">
              {modulePhases.map(([label, title, body]) => (
                <article className="rounded-lg border border-[var(--fm-border)] bg-black/25 p-4" key={label}>
                  <span className="inline-grid h-10 w-10 place-items-center rounded border border-[var(--fm-border-accent)] font-[var(--font-fm-mono)] text-xs text-[var(--fm-melon)]">
                    {label}
                  </span>
                  <h2 className="mt-3 text-lg font-black text-white">{title}</h2>
                  <p className="mt-2 text-sm leading-6 text-slate-400">{body}</p>
                </article>
              ))}
            </div>
          </FMPanel>

          <AntigravityFunDeck />

          <FMWorkLifeSkillsDeck />

          <FMPanel>
            <FMPanelHeader
              eyebrow="Registry"
              right={<FMMetaPill tone="green">Sequential unlocks</FMMetaPill>}
              title="Choose the next module."
              description="Autosave, proof events, and badges still run through the same registry and shell. This dashboard only makes the journey feel organized."
            />
            <div className="p-4">
              <EntranceFlowGate>
                <ModuleCatalog modules={MODULE_REGISTRY} />
              </EntranceFlowGate>
            </div>
          </FMPanel>
        </div>

        <aside className="grid content-start gap-4">
          <FMPanel>
            <FMPanelHeader eyebrow="Next best move" title="Stay on the runway" />
            <div className="grid gap-3 p-4 text-sm leading-6 text-slate-300">
              <p className="rounded-lg border border-[var(--fm-border)] bg-black/25 p-4">
                If the user has no narrative yet, route them to the first interview before asking them to pick modules.
              </p>
              <Link
                className="rounded-md bg-[var(--fm-melon)] px-4 py-3 text-center text-sm font-black text-black"
                href="/interview"
              >
                Start first interview
              </Link>
              <Link
                className="rounded-md border border-[var(--fm-border)] px-4 py-3 text-center text-sm font-semibold text-white transition hover:border-[var(--fm-border-accent)]"
                href="/coaches/build"
              >
                Build coach support
              </Link>
            </div>
          </FMPanel>
        </aside>
      </div>
    </FMProductShell>
  );
}
