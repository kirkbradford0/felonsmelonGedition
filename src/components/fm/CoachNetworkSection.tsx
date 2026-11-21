import Image from "next/image";
import Link from "next/link";

type PartnerValuePath = "FM Revenue Share" | "User Benefit" | "Both";

type TrustedVoice = {
  name: string;
  role: string;
  location: string;
  program: string;
  quote: string;
  valuePoints: string[];
  ctaPrimary: string;
  ctaPrimaryHref: string;
  ctaSecondary: string;
  ctaSecondaryHref: string;
  partnerValuePath: PartnerValuePath;
  proofImage?: {
    alt: string;
    height: number;
    src: string;
    width: number;
  };
};

const trustedVoices: TrustedVoice[] = [
  {
    name: "Joyce Callister",
    role: "Life Coach \u2022 Author \u2022 Advocate",
    location: "Salt Lake City, UT",
    program: "Moving Forward 121",
    quote: "I've lived it, learned it, and now I help others rise above it.",
    valuePoints: [
      "Real-world experience and empathy",
      "Coaching and mentoring methods",
      "Transformation testimony",
      "Reentry/support alignment",
    ],
    ctaPrimary: "View Coach Profile",
    ctaPrimaryHref: "/coaches/joyce",
    ctaSecondary: "Connect Through FM",
    ctaSecondaryHref: "/coaches/sparky",
    partnerValuePath: "Both",
    proofImage: {
      alt: "Proof of concept card for Joyce Callister",
      height: 1369,
      src: "/proof-joyce.png",
      width: 1149,
    },
  },
];

const systemLayers = [
  ["Proof", "What changed."],
  ["Narrative", "The story before judgment."],
  ["Coaches", "Trusted support network."],
  ["HyperJobs", "Opportunity layer."],
] as const;

function getPartnerValueLabel(valuePath: PartnerValuePath) {
  if (valuePath === "Both") {
    return "FM Revenue Share / User Benefit / Both";
  }

  return valuePath;
}

export default function CoachNetworkSection() {
  return (
    <section className="border-b border-[var(--fm-border)] px-5 py-14">
      <div className="mx-auto max-w-6xl">
        <div className="grid gap-8 lg:grid-cols-[0.82fr_1.18fr] lg:items-end">
          <div>
            <p className="fm-kicker">Coach Network</p>
            <h2 className="fm-display mt-4 text-3xl font-semibold leading-tight text-[var(--fm-cream)] sm:text-5xl">
              Trusted Voices
            </h2>
            <p className="mt-4 max-w-2xl text-lg leading-8 text-[var(--fm-body)]">
              Proof, narrative, coaches, and the network people can plug into.
            </p>
          </div>
          <p className="max-w-3xl text-sm leading-7 text-[var(--fm-muted)]">
            Felon&apos;s Melon is not only a Proof Packet tool. It is a network
            of people, coaches, employers, and resources that help users move
            forward.
          </p>
        </div>

        <div className="mt-8 grid gap-4">
          {trustedVoices.map((voice) => (
            <article
              className="overflow-hidden rounded-lg border border-[var(--fm-border)] bg-[linear-gradient(180deg,rgba(255,255,255,0.035),rgba(255,255,255,0)),var(--fm-surface)] shadow-[0_24px_70px_rgba(0,0,0,0.32)]"
              key={voice.name}
            >
              <div className="grid gap-0 xl:grid-cols-[22rem_1fr]">
                {voice.proofImage ? (
                  <div className="border-b border-[var(--fm-border)] bg-[#f6f0e7] p-2 xl:border-b-0 xl:border-r">
                    <Image
                      alt={voice.proofImage.alt}
                      className="h-full max-h-[30rem] w-full rounded-md object-cover object-top xl:max-h-none"
                      height={voice.proofImage.height}
                      src={voice.proofImage.src}
                      width={voice.proofImage.width}
                    />
                  </div>
                ) : null}

                <div className="p-5 sm:p-6 lg:p-7">
                  <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                    <div>
                      <p className="font-[var(--font-fm-mono)] text-[11px] font-semibold uppercase text-[var(--fm-gold-light)]">
                        Demo coach / partner
                      </p>
                      <h3 className="fm-display mt-3 text-3xl font-semibold leading-tight text-white">
                        {voice.name}
                      </h3>
                      <p className="mt-2 text-sm font-semibold text-[var(--fm-melon)]">
                        {voice.role}
                      </p>
                    </div>
                    <div className="rounded-md border border-[var(--fm-border)] bg-black/25 px-4 py-3">
                      <p className="font-[var(--font-fm-mono)] text-[10px] font-semibold uppercase text-[var(--fm-muted)]">
                        Partner Value Path
                      </p>
                      <p className="mt-1 text-sm font-semibold text-[var(--fm-gold-light)]">
                        {getPartnerValueLabel(voice.partnerValuePath)}
                      </p>
                    </div>
                  </div>

                  <blockquote className="mt-6 border-l border-[var(--fm-gold)] pl-4 text-lg leading-8 text-[var(--fm-cream)]">
                    {voice.quote}
                  </blockquote>

                  <div className="mt-6 grid gap-3 sm:grid-cols-2">
                    <div className="rounded-md border border-[var(--fm-border)] bg-black/25 p-4">
                      <p className="font-[var(--font-fm-mono)] text-[10px] font-semibold uppercase text-[var(--fm-muted)]">
                        Location
                      </p>
                      <p className="mt-2 text-sm font-semibold text-white">
                        {voice.location}
                      </p>
                    </div>
                    <div className="rounded-md border border-[var(--fm-border)] bg-black/25 p-4">
                      <p className="font-[var(--font-fm-mono)] text-[10px] font-semibold uppercase text-[var(--fm-muted)]">
                        Program
                      </p>
                      <p className="mt-2 text-sm font-semibold text-white">
                        {voice.program}
                      </p>
                    </div>
                  </div>

                  <div className="mt-6">
                    <p className="font-[var(--font-fm-mono)] text-[11px] font-semibold uppercase text-[var(--fm-gold-light)]">
                      Value
                    </p>
                    <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                      {voice.valuePoints.map((point) => (
                        <li
                          className="flex gap-3 rounded-md border border-[var(--fm-border)] bg-black/20 p-3 text-sm leading-6 text-[var(--fm-body)]"
                          key={point}
                        >
                          <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-[var(--fm-melon)]" />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                    <Link
                      className="fm-button-primary inline-flex items-center justify-center rounded px-5 py-4 text-sm font-semibold uppercase"
                      href={voice.ctaPrimaryHref}
                    >
                      {voice.ctaPrimary}
                    </Link>
                    <Link
                      className="fm-button-secondary inline-flex items-center justify-center rounded px-5 py-4 text-sm font-semibold uppercase"
                      href={voice.ctaSecondaryHref}
                    >
                      {voice.ctaSecondary}
                    </Link>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>

        <div className="mt-5 rounded-lg border border-[var(--fm-border)] bg-black/20 p-5">
          <p className="font-[var(--font-fm-mono)] text-[11px] font-semibold uppercase text-[var(--fm-muted)]">
            Monetization rule
          </p>
          <p className="mt-2 max-w-4xl text-sm leading-7 text-[var(--fm-body)]">
            Every coach, resource, or partner added later should support at
            least one value path: FM earns referral, affiliate, or revenue-share
            income; the user receives a real discount, benefit, opportunity, or
            support; or both.
          </p>
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-4">
          {systemLayers.map(([title, body]) => (
            <div
              className="rounded-md border border-[var(--fm-border)] bg-[var(--fm-surface)] p-4"
              key={title}
            >
              <p className="font-[var(--font-fm-mono)] text-[11px] font-semibold uppercase text-[var(--fm-gold-light)]">
                {title}
              </p>
              <p className="mt-2 text-sm leading-6 text-[var(--fm-body)]">
                {body}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
