// SPARKY EDITION - FM watermelon logo. Ported from Idea-Repo Vite implementation.

export default function FMLogo({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <svg width="34" height="34" viewBox="0 0 36 36" fill="none" aria-hidden="true">
        <circle cx="18" cy="18" r="18" fill="#050505" />
        <path d="M6 22 A12 12 0 0 1 30 22 Z" fill="var(--fm-melon)" />
        <path d="M10.5 21 A7.5 7.5 0 0 1 25.5 21 Z" fill="var(--fm-pink)" />
        <path
          d="M6 22 A12 12 0 0 1 30 22"
          stroke="#1a7a09"
          strokeWidth="2.5"
          fill="none"
        />
        <ellipse cx="13" cy="20" rx="1.2" ry="1.8" fill="#050505" transform="rotate(-15 13 20)" />
        <ellipse cx="18" cy="19" rx="1.2" ry="1.8" fill="#050505" />
        <ellipse cx="23" cy="20" rx="1.2" ry="1.8" fill="#050505" transform="rotate(15 23 20)" />
      </svg>
      <span
        className="hidden text-base font-bold tracking-widest sm:inline"
        style={{ color: "var(--fm-melon)", letterSpacing: "0.12em" }}
      >
        FELONS MELON
      </span>
    </div>
  );
}
