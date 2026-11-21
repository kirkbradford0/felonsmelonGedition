"use client";

import type { FMToolRegistryItem } from "../../types/fm-dashboard";

type FMToolsCardProps = {
  onNavigate: (href: string) => void;
  tools: FMToolRegistryItem[];
};

export default function FMToolsCard({ onNavigate, tools }: FMToolsCardProps) {
  return (
    <section className="rounded-lg border border-white/10 bg-[#111111] p-5">
      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#e8c96d]">
        Growth
      </p>
      <h2 className="mt-2 text-2xl font-black text-white">Tools for Growth</h2>
      <div className="mt-5 grid gap-3">
        {tools.map((tool) => (
          <div
            className="flex flex-col gap-3 rounded-md border border-white/10 bg-black/35 p-4 sm:flex-row sm:items-center sm:justify-between"
            key={tool.id}
          >
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-semibold text-white">{tool.title}</p>
                {tool.state === "coming_soon" ? (
                  <span className="rounded-md border border-white/10 px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/45">
                    Coming soon
                  </span>
                ) : null}
              </div>
              <p className="mt-1 text-sm leading-6 text-white/60">{tool.description}</p>
            </div>
            {tool.href ? (
              <button
                className="rounded-md border border-white/10 px-3 py-2 text-sm font-semibold text-white"
                onClick={() => onNavigate(tool.href ?? "#")}
                type="button"
              >
                Open
              </button>
            ) : (
              <span className="rounded-md border border-white/10 px-3 py-2 text-sm font-semibold text-white/45">
                {tool.state === "coming_soon" ? "In development" : "Available here"}
              </span>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
