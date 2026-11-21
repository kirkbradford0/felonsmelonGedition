"use client";

import { useCallback, useEffect, useState } from "react";
import {
  DEFAULT_COACH_RUNTIME_CONFIG,
  type CoachRuntimeConfig,
  type CoachRuntimeMode,
} from "../../lib/coaches/config";

type ConfigResponse = {
  ok?: boolean;
  runtime?: CoachRuntimeConfig;
  error?: string;
};

export function useCoachRuntimeConfig(initialRuntime?: CoachRuntimeConfig) {
  const [runtime, setRuntime] = useState<CoachRuntimeConfig>(
    initialRuntime ?? DEFAULT_COACH_RUNTIME_CONFIG,
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/coaches/config", { cache: "no-store" });
      const data = (await response.json()) as ConfigResponse;

      if (!response.ok || !data.runtime) {
        throw new Error(data.error ?? "Runtime config unavailable.");
      }

      setRuntime(data.runtime);
      return data.runtime;
    } catch (issue) {
      const message = issue instanceof Error ? issue.message : "Runtime config unavailable.";
      setError(message);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const updateRuntime = useCallback(
    async (updates: Partial<CoachRuntimeConfig>, mode?: CoachRuntimeMode) => {
      setLoading(true);
      setError("");

      try {
        const response = await fetch("/api/coaches/config", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mode, updates }),
        });
        const data = (await response.json()) as ConfigResponse;

        if (!response.ok || !data.runtime) {
          throw new Error(data.error ?? "Runtime config update failed.");
        }

        setRuntime(data.runtime);
        return data.runtime;
      } catch (issue) {
        const message = issue instanceof Error ? issue.message : "Runtime config update failed.";
        setError(message);
        return null;
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return {
    runtime,
    setRuntime,
    loading,
    error,
    refresh,
    updateRuntime,
  };
}
