import Link from "next/link";
import FMProductShell from "../../components/fm/FMProductShell";
import { FMMetaPill, FMPanel, FMPanelHeader } from "../../components/fm/FMProductPrimitives";

const housingSteps = [
  {
    label: "Tonight",
    title: "Know where you sleep",
    body: "Pick the safest realistic option for the next 24 hours before chasing long-term paperwork.",
    tone: "red" as const,
  },
  {
    label: "72 hours",
    title: "Stabilize the short runway",
    body: "Log shelter, couch, recovery housing, motel, or program leads and keep one backup option visible.",
    tone: "yellow" as const,
  },
  {
    label: "7 days",
    title: "Build landlord proof",
    body: "Turn income, program attendance, references, and consistency into a housing-safe packet.",
    tone: "melon" as const,
  },
  {
    label: "30 days",
    title: "Move from emergency to base",
    body: "Track applications, denials, follow-ups, and stability wins so one rejection does not erase progress.",
    tone: "green" as const,
  },
];

const packetItems = [
  "Housing narrative draft",
  "Income or job-search signal",
  "Reference / support contact list",
  "Program, recovery, or compliance proof",
  "Application and follow-up log",
];

export default function HousingDashboardPage() {
  return (
    <FMProductShell
      description="A calm housing command board for what matters first: tonight, the next 72 hours, the next landlord packet, and the proof that keeps the user from starting over."
      eyebrow="Housing"
      rightSlot={
        <Link
          className="inline-flex rounded-md bg-[var(--fm-melon)] px-4 py-3 text-sm font-black text-black"
          href="/interview"
        >
          Start housing intake
        </Link>
      }
      title="Housing dashboard"
      planStatus="free"
      referralsCount={0}
    >
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="grid gap-4">
          <FMPanel>
            <FMPanelHeader
              eyebrow="Flight path"
              right={<FMMetaPill tone="yellow">Safety first</FMMetaPill>}
              title="Do not make housing feel like a blank wall."
              description="This dashboard turns housing into a sequence: tonight, 72 hours, packet, then base. It is not legal advice and it does not share user data without consent."
            />
            <div className="grid gap-3 p-4 md:grid-cols-2">
              {housingSteps.map((step) => (
                <article className="rounded-lg border border-[var(--fm-border)] bg-black/25 p-4" key={step.label}>
                  <FMMetaPill tone={step.tone}>{step.label}</FMMetaPill>
                  <h2 className="mt-3 text-lg font-black text-white">{step.title}</h2>
                  <p className="mt-2 text-sm leading-6 text-slate-400">{step.body}</p>
                </article>
              ))}
            </div>
          </FMPanel>

          <FMPanel>
            <FMPanelHeader
              eyebrow="User protection"
              right={<FMMetaPill tone="green">Consent locked</FMMetaPill>}
              title="Housing proof stays private until the user chooses otherwise."
              description="The app can prepare a landlord-safe packet, but export and sharing must remain user-controlled. Sensitive recovery, legal, or family details stay abstract unless the user explicitly includes them."
            />
            <div className="grid gap-3 p-4 md:grid-cols-3">
              {[
                ["Private by default", "Drafts stay inside FM/local session until saved or exported."],
                ["No oversharing", "Use stability and follow-through language before sensitive backstory."],
                ["Emergency aware", "If tonight is unsafe, route to immediate shelter/support options first."],
              ].map(([title, body]) => (
                <div className="rounded-lg border border-[var(--fm-border)] bg-black/25 p-4" key={title}>
                  <p className="text-sm font-black text-white">{title}</p>
                  <p className="mt-2 text-sm leading-6 text-slate-400">{body}</p>
                </div>
              ))}
            </div>
          </FMPanel>
        </div>

        <aside className="grid content-start gap-4">
          <FMPanel>
            <FMPanelHeader eyebrow="Packet readiness" title="Landlord-safe packet" />
            <div className="grid gap-3 p-4">
              {packetItems.map((item, index) => (
                <div className="flex items-center gap-3 rounded-lg border border-[var(--fm-border)] bg-black/25 p-3" key={item}>
                  <span className="grid h-8 w-8 place-items-center rounded border border-[var(--fm-border-accent)] font-[var(--font-fm-mono)] text-xs text-[var(--fm-melon)]">
                    {index + 1}
                  </span>
                  <p className="text-sm font-semibold text-slate-200">{item}</p>
                </div>
              ))}
              <Link
                className="rounded-md border border-[var(--fm-border)] px-4 py-3 text-center text-sm font-semibold text-white transition hover:border-[var(--fm-border-accent)]"
                href="/support-packet"
              >
                Open support packet
              </Link>
            </div>
          </FMPanel>
        </aside>
      </div>
    </FMProductShell>
  );
}
