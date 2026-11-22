// SPARKY EDITION — Tesla intro screen.
// Ported from Idea-Repo Vite implementation. Adapted to Next.js App Router.
// Animated 1800s Tesla silhouette with dynamic spark particle system + glowing CTA.

"use client";

import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import FMLogo from "./FMLogo";

const PAGE_VARIANTS = {
  initial: { opacity: 0, scale: 0.97 },
  animate: { opacity: 1, scale: 1, transition: { duration: 0.6 } },
  exit: { opacity: 0, scale: 1.03, transition: { duration: 0.4 } },
};

type Spark = {
  id: string;
  x: number;
  y: number;
  dx: number;
  dy: number;
};

function TeslaSilhouette() {
  return (
    <svg
      className="tesla-figure"
      width="200"
      height="360"
      viewBox="0 0 200 360"
      fill="none"
      aria-label="Nikola Tesla silhouette"
    >
      <defs>
        <filter id="glow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <g filter="url(#glow)" fill="#39FF14" opacity="0.88">
        {/* Top hat — tall crown */}
        <rect x="74" y="8" width="52" height="46" rx="4" />
        {/* Hat brim */}
        <rect x="58" y="50" width="84" height="9" rx="4" />
        {/* Head */}
        <ellipse cx="100" cy="83" rx="21" ry="24" />
        {/* Collar / cravat */}
        <path d="M89 105 L100 120 L111 105 Q100 101 89 105Z" />
        {/* Jacket body */}
        <path d="M62 118 Q74 110 89 108 L100 132 L111 108 Q126 110 138 118 L146 238 L54 238 Z" />
        {/* Lapels — slightly darker cutouts */}
        <path
          d="M89 108 L100 132 L111 108 Q100 115 89 108Z"
          fill="#0a0a0f"
          opacity="0.4"
        />
        {/* Left arm */}
        <path d="M62 122 L40 198 L46 200 L66 130 Z" />
        {/* Cane shaft */}
        <rect x="30" y="196" width="5" height="84" rx="2.5" />
        {/* Cane handle */}
        <path d="M22 196 Q32 185 42 196" stroke="#39FF14" strokeWidth="4" fill="none" />
        {/* Right arm */}
        <path d="M138 122 L160 188 L154 190 L134 128 Z" />
        {/* Trousers */}
        <path d="M76 236 L69 342 L90 342 L100 278 L110 342 L131 342 L124 236 Z" />
        {/* Shoes */}
        <ellipse cx="79" cy="344" rx="14" ry="5" />
        <ellipse cx="121" cy="344" rx="14" ry="5" />
        {/* Pocket square detail */}
        <rect x="116" y="148" width="10" height="8" rx="2" fill="#39FF14" opacity="0.5" />
      </g>
    </svg>
  );
}

function SparkParticle({ x, y, dx, dy }: { x: number; y: number; dx: number; dy: number }) {
  return (
    <div
      className="spark-particle"
      style={
        {
          left: x,
          top: y,
          "--dx": `${dx}px`,
          "--dy": `${dy}px`,
        } as React.CSSProperties
      }
    />
  );
}

export default function TeslaIntro() {
  const router = useRouter();
  const [sparks, setSparks] = useState<Spark[]>([]);
  const [activeKitBadge, setActiveKitBadge] = useState<string | null>(null);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const kitParam = params.get("kit")?.toUpperCase();
      if (kitParam) {
        setActiveKitBadge(`FREE KIT ${kitParam} LOADED · SPARKY INTAKE READY`);
        return;
      }
      const savedKit = window.localStorage.getItem("fm-selected-free-kit");
      if (savedKit) {
        const parsed = JSON.parse(savedKit) as { code?: string; lpNumber?: string };
        if (parsed.code) {
          setActiveKitBadge(
            `${parsed.lpNumber ? `${parsed.lpNumber} · ` : ""}FREE KIT ${parsed.code} LOADED · SPARKY INTAKE READY`,
          );
        }
      }
    } catch {
      // Ignore storage access issues
    }
  }, []);

  useEffect(() => {
    const spawnSparks = () => {
      const cx = 148; // horizontal center of Tesla in container
      const cy = 155; // vertical center of Tesla figure
      const batch: Spark[] = Array.from({ length: 7 }, (_, i) => ({
        id: `${Date.now()}-${i}`,
        x: cx + (Math.random() - 0.5) * 130,
        y: cy + (Math.random() - 0.5) * 220,
        dx: (Math.random() - 0.5) * 90,
        dy: -(Math.random() * 70 + 15),
      }));
      setSparks((prev) => [...prev.slice(-30), ...batch]);
    };

    spawnSparks();
    const spawn = window.setInterval(spawnSparks, 680);
    const cleanup = window.setInterval(() => {
      const cutoff = Date.now() - 1500;
      setSparks((prev) =>
        prev.filter((s) => parseInt(s.id.split("-")[0], 10) > cutoff),
      );
    }, 1500);

    return () => {
      window.clearInterval(spawn);
      window.clearInterval(cleanup);
    };
  }, []);

  return (
    <motion.div
      className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden bg-fm-bg-deep"
      variants={PAGE_VARIANTS}
      initial="initial"
      animate="animate"
      exit="exit"
    >
      <FMLogo className="absolute left-5 top-5 z-50" />

      {/* Spark layer */}
      <div className="pointer-events-none absolute inset-0 z-10">
        {sparks.map((s) => (
          <SparkParticle key={s.id} {...s} />
        ))}
      </div>

      {/* Subtle radial glow behind Tesla */}
      <div
        className="pointer-events-none absolute z-0 rounded-full"
        style={{
          width: 340,
          height: 340,
          background: "radial-gradient(circle, #39FF1412 0%, transparent 70%)",
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -60%)",
        }}
      />

      {/* Tesla figure */}
      <motion.div
        className="relative z-20 mb-8"
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.3, duration: 0.85, ease: "easeOut" }}
      >
        <TeslaSilhouette />
      </motion.div>

      {/* CTA block */}
      <motion.div
        className="relative z-30 flex flex-col items-center gap-3 px-4 text-center"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.95, duration: 0.5 }}
      >
        {activeKitBadge && (
          <span className="rounded-full border border-[#39FF14]/40 bg-[#39FF14]/10 px-3.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#39FF14]">
            {activeKitBadge}
          </span>
        )}
        <p className="text-xs uppercase tracking-[0.25em] text-fm-muted-cool">
          Reentry starts here · Free Sparky &amp; Nikola Intake
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            className="fm-btn-primary px-8 py-4 text-base"
            onClick={() => router.push("/interview")}
            type="button"
          >
            Start Split-Screen Sparky Interview + Context Sheet →
          </button>
          <button
            className="rounded-xl border border-[#39FF14]/40 bg-black/50 px-6 py-4 font-mono text-xs font-bold uppercase tracking-wider text-[#39FF14] hover:bg-[#39FF14]/15"
            onClick={() => router.push("/start/gender")}
            type="button"
          >
            Classic Intake Wizard →
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
