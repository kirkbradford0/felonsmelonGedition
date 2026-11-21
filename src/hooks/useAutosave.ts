"use client";

import { useEffect, useRef, useState } from "react";

export type AutosaveStatus = "idle" | "saving" | "saved" | "error";

export function useAutosave<T>({
  value,
  onSave,
  delayMs = 750,
  enabled = true,
}: {
  value: T;
  onSave: (value: T) => Promise<void> | void;
  delayMs?: number;
  enabled?: boolean;
}) {
  const [status, setStatus] = useState<AutosaveStatus>("idle");
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const timeoutRef = useRef<number | null>(null);
  const latestValueRef = useRef(value);

  useEffect(() => {
    latestValueRef.current = value;
  }, [value]);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    if (timeoutRef.current) {
      window.clearTimeout(timeoutRef.current);
    }

    setStatus("saving");

    timeoutRef.current = window.setTimeout(() => {
      Promise.resolve(onSave(latestValueRef.current))
        .then(() => {
          setStatus("saved");
          setLastSavedAt(new Date().toISOString());
        })
        .catch(() => {
          setStatus("error");
        });
    }, delayMs);

    return () => {
      if (timeoutRef.current) {
        window.clearTimeout(timeoutRef.current);
      }
    };
  }, [delayMs, enabled, onSave, value]);

  return {
    status,
    lastSavedAt,
    isSaving: status === "saving",
    isSaved: status === "saved",
    isError: status === "error",
  };
}

