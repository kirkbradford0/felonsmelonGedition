"use client";

import { useEffect, useRef, useState } from "react";
import { CLAW_DEBOUNCE_MS, CLAW_MIN_SKILL_LENGTH } from "../lib/fm/claw/search";
import type { ClawSearchResponse } from "../lib/fm/claw/types";

type UseClawSearchOptions = {
  skill: string;
  cityState?: string;
  employerTarget?: string;
  enabled?: boolean;
};

type ClawStatus = "idle" | "searching" | "result" | "empty" | "error";

export function useClawSearch({
  skill,
  cityState = "",
  employerTarget = "",
  enabled = true,
}: UseClawSearchOptions) {
  const [status, setStatus] = useState<ClawStatus>("idle");
  const [data, setData] = useState<ClawSearchResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);

  useEffect(() => {
    if (!enabled) {
      setStatus("idle");
      setData(null);
      setError(null);
      return;
    }

    const trimmed = skill.trim();

    if (trimmed.length < CLAW_MIN_SKILL_LENGTH) {
      setStatus("idle");
      setData(null);
      setError(null);
      return;
    }

    setStatus("searching");
    setError(null);

    const timer = window.setTimeout(() => {
      const currentRequest = ++requestId.current;

      async function search() {
        try {
          const params = new URLSearchParams({
            skill: trimmed,
            cityState,
            employerTarget,
          });

          const response = await fetch(`/api/fm/claw/search?${params.toString()}`, {
            cache: "no-store",
          });

          const payload = (await response.json().catch(() => null)) as ClawSearchResponse | null;

          if (currentRequest !== requestId.current) {
            return;
          }

          if (!response.ok || !payload?.ok) {
            setStatus("error");
            setData(null);
            setError(payload?.error ?? "Claw search failed.");
            return;
          }

          setData(payload);

          if (payload.topJob) {
            setStatus("result");
            return;
          }

          setStatus(payload.resultCount > 0 ? "result" : "empty");
        } catch (issue) {
          if (currentRequest !== requestId.current) {
            return;
          }

          setStatus("error");
          setData(null);
          setError(issue instanceof Error ? issue.message : "Claw search failed.");
        }
      }

      void search();
    }, CLAW_DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timer);
    };
  }, [skill, cityState, employerTarget, enabled]);

  return { status, data, error };
}