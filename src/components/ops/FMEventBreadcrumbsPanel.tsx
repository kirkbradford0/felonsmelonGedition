"use client";

import { useEffect, useState } from "react";
import {
  listFMEventBreadcrumbs,
  type FMEventBreadcrumb,
} from "../../lib/fm-event-breadcrumbs";

export default function FMEventBreadcrumbsPanel() {
  const [events, setEvents] = useState<FMEventBreadcrumb[]>([]);

  useEffect(() => {
    setEvents(listFMEventBreadcrumbs());
  }, []);

  return (
    <section className="border border-white/10 bg-[#101010] p-5">
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-white/45">
        Local event breadcrumbs
      </p>
      <p className="mt-2 text-sm leading-6 text-white/60">
        In-memory debug trail only. No third-party analytics are connected.
      </p>
      <div className="mt-4 grid gap-2">
        {events.length ? (
          events.map((event) => (
            <div
              className="rounded-md border border-white/10 bg-black/30 px-3 py-2 text-sm text-white/70"
              key={event.id}
            >
              <span className="font-mono text-[#00ff41]">{event.name}</span>
              <span className="mx-2 text-white/25">/</span>
              <span>{event.path}</span>
              {event.detail ? <span className="ml-2 text-white/45">{event.detail}</span> : null}
            </div>
          ))
        ) : (
          <p className="rounded-md border border-white/10 bg-black/30 px-3 py-2 text-sm text-white/45">
            No local breadcrumbs in this browser session yet.
          </p>
        )}
      </div>
    </section>
  );
}

