"use client";

import { useMemo, useState } from "react";
import { detectFamilyMembersInText } from "../../lib/fm-family-detection";

const sampleText =
  "Joyce asked about Wiley. Dillon may need a steadier check-in. Brandon may test the flow later. Mom and Ray might want the simple version.";

export default function FMFamilyDetectionPreview() {
  const [text, setText] = useState(sampleText);
  const detection = useMemo(() => detectFamilyMembersInText(text), [text]);

  return (
    <section className="rounded-lg border border-white/10 bg-[#0b0d10] p-5 shadow-[0_18px_50px_rgba(0,0,0,0.24)]">
      <div className="flex flex-col gap-2">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#e8c96d]">
          Dev utility
        </p>
        <h2 className="text-xl font-black text-white">Family detection preview</h2>
        <p className="max-w-3xl text-sm leading-6 text-slate-400">
          Test private name recognition with normal text. Detection stays local and
          deterministic.
        </p>
      </div>

      <label className="mt-5 block text-sm font-semibold text-slate-200" htmlFor="family-detection">
        Text to inspect
      </label>
      <textarea
        id="family-detection"
        value={text}
        onChange={(event) => setText(event.target.value)}
        rows={6}
        className="mt-2 w-full resize-y rounded-lg border border-white/10 bg-black/50 px-3 py-3 text-sm leading-6 text-white outline-none transition focus:border-[#00ff41] focus:ring-2 focus:ring-[#00ff41]/25"
        spellCheck="true"
      />

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <div className="rounded-lg border border-white/10 bg-black/35 p-4">
          <h3 className="text-sm font-bold text-white">Matched family</h3>
          {detection.matches.length > 0 ? (
            <ul className="mt-3 space-y-2">
              {detection.matches.map((member) => (
                <li
                  key={member.id}
                  className="flex flex-col gap-1 rounded-md border border-white/10 bg-white/[0.03] px-3 py-2 sm:flex-row sm:items-center sm:justify-between"
                >
                  <span className="text-sm font-semibold text-white">{member.fullName}</span>
                  <span className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
                    {member.role}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-slate-500">No family matches detected.</p>
          )}
        </div>

        <div className="rounded-lg border border-white/10 bg-black/35 p-4">
          <h3 className="text-sm font-bold text-white">Behind-the-scenes lines</h3>
          {detection.easterEggs.length > 0 ? (
            <ul className="mt-3 space-y-2">
              {detection.easterEggs.map((line) => (
                <li
                  key={line}
                  className="rounded-md border border-[#00ff41]/20 bg-[#00ff41]/10 px-3 py-2 text-sm leading-6 text-[#fed7aa]"
                >
                  {line}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-slate-500">No private recognition lines active.</p>
          )}
        </div>
      </div>
    </section>
  );
}
