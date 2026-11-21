"use client";

import { useEffect, useMemo, useState } from "react";
import { getRecoveryVaultAuthHeaders } from "../../lib/recovery-vault/client-api";
import type { RecoveryWorksheet, WorksheetPack } from "../../lib/recovery-vault/types";
import { FMMetaPill, FMPanel, FMPanelHeader } from "../fm/FMProductPrimitives";

type WorksheetDraft = {
  worksheet_id: string;
  responses: Record<string, string>;
  status: "in_progress" | "completed";
  updated_at: string;
};

type WorksheetEvent = {
  worksheet_id: string;
  event_type: string;
};

type WorksheetPageState = {
  worksheets: RecoveryWorksheet[];
  packs: WorksheetPack[];
  drafts: WorksheetDraft[];
  events: WorksheetEvent[];
};

type LoadState = "loading" | "ready" | "error";

function formatMoney(cents: number) {
  return `$${(cents / 100).toFixed(2)}`;
}

export default function RecoveryVaultWorksheets() {
  const [state, setState] = useState<LoadState>("loading");
  const [error, setError] = useState("");
  const [data, setData] = useState<WorksheetPageState>({
    worksheets: [],
    packs: [],
    drafts: [],
    events: [],
  });
  const [selectedWorksheetId, setSelectedWorksheetId] = useState("");
  const [responses, setResponses] = useState<Record<string, string>>({});
  const [reflection, setReflection] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  const load = async () => {
    setState("loading");
    setError("");

    try {
      const headers = await getRecoveryVaultAuthHeaders();
      const response = await fetch("/api/recovery-vault/worksheets", {
        headers,
        cache: "no-store",
      });
      const payload = (await response.json()) as {
        ok?: boolean;
        error?: string;
        worksheets?: RecoveryWorksheet[];
        packs?: WorksheetPack[];
        drafts?: WorksheetDraft[];
        events?: WorksheetEvent[];
      };

      if (!response.ok || !payload.ok) {
        throw new Error(payload.error || "Could not load worksheets.");
      }

      const worksheets = payload.worksheets ?? [];
      const drafts = payload.drafts ?? [];
      const initialId = selectedWorksheetId || worksheets[0]?.id || "";
      const initialDraft = drafts.find((item) => item.worksheet_id === initialId);

      setData({
        worksheets,
        packs: payload.packs ?? [],
        drafts,
        events: payload.events ?? [],
      });
      setSelectedWorksheetId(initialId);
      setResponses((initialDraft?.responses as Record<string, string> | undefined) ?? {});
      setState("ready");
    } catch (issue) {
      setState("error");
      setError(issue instanceof Error ? issue.message : "Could not load worksheets.");
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const selectedWorksheet = useMemo(
    () => data.worksheets.find((worksheet) => worksheet.id === selectedWorksheetId) ?? null,
    [data.worksheets, selectedWorksheetId],
  );

  const selectedDraft = useMemo(
    () => data.drafts.find((item) => item.worksheet_id === selectedWorksheetId) ?? null,
    [data.drafts, selectedWorksheetId],
  );

  const favorites = useMemo(() => {
    const ids = new Set<string>();
    data.events.forEach((event) => {
      if (event.event_type === "favorite") {
        ids.add(event.worksheet_id);
      }
    });
    return ids;
  }, [data.events]);

  const bookmarks = useMemo(() => {
    const ids = new Set<string>();
    data.events.forEach((event) => {
      if (event.event_type === "bookmark") {
        ids.add(event.worksheet_id);
      }
    });
    return ids;
  }, [data.events]);

  const trackEvent = async (
    worksheetId: string,
    eventType: "preview" | "print" | "download" | "bookmark" | "favorite" | "folder_add",
    payload?: Record<string, unknown>,
  ) => {
    const headers = await getRecoveryVaultAuthHeaders();
    await fetch("/api/recovery-vault/worksheets", {
      method: "POST",
      headers,
      body: JSON.stringify({
        action: "event",
        worksheetId,
        eventType,
        payload: payload ?? {},
      }),
    });
  };

  const saveWorksheet = async (status: "in_progress" | "completed") => {
    if (!selectedWorksheet) {
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const headers = await getRecoveryVaultAuthHeaders();
      const response = await fetch("/api/recovery-vault/worksheets", {
        method: "POST",
        headers,
        body: JSON.stringify({
          action: "save_digital",
          worksheetId: selectedWorksheet.id,
          title: selectedWorksheet.title,
          responses,
          status,
          reflectionPrompt: "What changed in your response pattern after completing this worksheet?",
          reflectionResponse: reflection.trim(),
          visibility: "private",
        }),
      });

      const payload = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !payload.ok) {
        throw new Error(payload.error || "Could not save worksheet.");
      }

      setNotice(status === "completed" ? "Worksheet marked complete." : "Worksheet draft saved.");
      await load();
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Could not save worksheet.");
    } finally {
      setSaving(false);
    }
  };

  const downloadPdf = async () => {
    if (!selectedWorksheet) {
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const headers = await getRecoveryVaultAuthHeaders();
      const response = await fetch("/api/recovery-vault/worksheet-pdf", {
        method: "POST",
        headers,
        body: JSON.stringify({
          worksheetId: selectedWorksheet.id,
          responses,
        }),
      });
      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(payload?.error || "Could not generate PDF.");
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${selectedWorksheet.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.pdf`;
      anchor.click();
      URL.revokeObjectURL(url);
      await trackEvent(selectedWorksheet.id, "download");
      setNotice("Worksheet PDF downloaded.");
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Could not generate PDF.");
    } finally {
      setSaving(false);
    }
  };

  const purchasePack = async (pack: WorksheetPack) => {
    setSaving(true);
    setError("");
    setNotice("");

    try {
      const headers = await getRecoveryVaultAuthHeaders();
      const response = await fetch("/api/recovery-vault/worksheets", {
        method: "POST",
        headers,
        body: JSON.stringify({
          action: "purchase_pack",
          packId: pack.id,
          amountCents: pack.priceCents,
          status: "preview",
        }),
      });
      const payload = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !payload.ok) {
        throw new Error(payload.error || "Could not save purchase event.");
      }
      setNotice(`Saved purchase intent for ${pack.title}.`);
      await load();
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Could not save purchase event.");
    } finally {
      setSaving(false);
    }
  };

  if (state === "loading") {
    return (
      <FMPanel className="grid min-h-[260px] place-items-center">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-amber-300 border-t-transparent" />
      </FMPanel>
    );
  }

  if (state === "error") {
    return (
      <FMPanel className="p-6">
        <p className="text-red-200">{error}</p>
      </FMPanel>
    );
  }

  return (
    <div className="grid gap-4">
      <FMPanel>
        <FMPanelHeader
          eyebrow="Worksheet Store"
          title="Printable + digital recovery worksheet system"
          description="Browse structured worksheets, save responses digitally, and export clean print-ready PDFs."
        />
        <div className="grid gap-3 p-4 md:grid-cols-2 xl:grid-cols-3">
          {data.packs.map((pack) => (
            <div className="rounded-lg border border-white/10 bg-black/20 p-4" key={pack.id}>
              <p className="text-sm font-semibold text-white">{pack.title}</p>
              <p className="mt-2 text-xs text-slate-400">{pack.summary}</p>
              <div className="mt-3 flex items-center justify-between">
                <FMMetaPill tone="yellow">{formatMoney(pack.priceCents)}</FMMetaPill>
                <button
                  className="rounded-md border border-white/20 px-3 py-1.5 text-xs font-semibold"
                  disabled={saving}
                  onClick={() => {
                    void purchasePack(pack);
                  }}
                  type="button"
                >
                  Save purchase intent
                </button>
              </div>
            </div>
          ))}
        </div>
      </FMPanel>

      <div className="grid gap-4 xl:grid-cols-[0.9fr_1.1fr]">
        <FMPanel>
          <FMPanelHeader
            eyebrow="Library"
            title="Worksheet catalog"
            description="Practical, non-judgmental, and process-focused."
          />
          <div className="grid gap-2 p-4">
            {data.worksheets.map((worksheet) => {
              const active = worksheet.id === selectedWorksheetId;
              const draftStatus = data.drafts.find((item) => item.worksheet_id === worksheet.id)?.status;
              return (
                <button
                  className={`rounded-lg border p-3 text-left transition ${
                    active
                      ? "border-amber-300/60 bg-amber-300/10"
                      : "border-white/10 bg-black/20 hover:border-white/25"
                  }`}
                  key={worksheet.id}
                  onClick={() => {
                    setSelectedWorksheetId(worksheet.id);
                    const draft = data.drafts.find((item) => item.worksheet_id === worksheet.id);
                    setResponses((draft?.responses as Record<string, string> | undefined) ?? {});
                    setReflection("");
                    void trackEvent(worksheet.id, "preview");
                  }}
                  type="button"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-white">{worksheet.title}</p>
                    <div className="flex gap-1">
                      {favorites.has(worksheet.id) ? <FMMetaPill tone="pink">Fav</FMMetaPill> : null}
                      {bookmarks.has(worksheet.id) ? <FMMetaPill tone="blue">Saved</FMMetaPill> : null}
                      {draftStatus === "completed" ? <FMMetaPill tone="green">Done</FMMetaPill> : null}
                    </div>
                  </div>
                  <p className="mt-2 text-xs text-slate-400">{worksheet.summary}</p>
                </button>
              );
            })}
          </div>
        </FMPanel>

        <FMPanel>
          <FMPanelHeader
            eyebrow="Digital Workbook"
            title={selectedWorksheet?.title ?? "Select a worksheet"}
            description="Complete digitally, then download a printable PDF copy."
            right={
              selectedDraft ? (
                <FMMetaPill tone={selectedDraft.status === "completed" ? "green" : "teal"}>
                  {selectedDraft.status === "completed" ? "Completed" : "In progress"}
                </FMMetaPill>
              ) : null
            }
          />
          {selectedWorksheet ? (
            <div className="grid gap-3 p-4">
              {selectedWorksheet.prompts.map((prompt) => (
                <label className="grid gap-2" key={prompt}>
                  <span className="text-xs uppercase tracking-[0.16em] text-slate-400">{prompt}</span>
                  <textarea
                    className="min-h-20 rounded-lg border border-white/15 bg-black/25 px-3 py-2 text-sm text-white outline-none"
                    onChange={(event) =>
                      setResponses((current) => ({
                        ...current,
                        [prompt]: event.currentTarget.value,
                      }))
                    }
                    value={responses[prompt] ?? ""}
                  />
                </label>
              ))}

              <label className="grid gap-2">
                <span className="text-xs uppercase tracking-[0.16em] text-slate-400">Reflection (optional)</span>
                <textarea
                  className="min-h-20 rounded-lg border border-white/15 bg-black/25 px-3 py-2 text-sm text-white outline-none"
                  onChange={(event) => setReflection(event.currentTarget.value)}
                  placeholder="What shifted while completing this worksheet?"
                  value={reflection}
                />
              </label>

              {notice ? <p className="text-sm text-emerald-200">{notice}</p> : null}
              {error ? <p className="text-sm text-red-200">{error}</p> : null}

              <div className="flex flex-wrap gap-2">
                <button
                  className="rounded-lg border border-white/20 px-4 py-2 text-sm font-semibold"
                  disabled={saving}
                  onClick={() => {
                    void saveWorksheet("in_progress");
                  }}
                  type="button"
                >
                  Save draft
                </button>
                <button
                  className="rounded-lg bg-emerald-300 px-4 py-2 text-sm font-black text-black"
                  disabled={saving}
                  onClick={() => {
                    void saveWorksheet("completed");
                  }}
                  type="button"
                >
                  Mark complete
                </button>
                <button
                  className="rounded-lg border border-amber-300/40 bg-amber-300/10 px-4 py-2 text-sm font-semibold text-amber-100"
                  disabled={saving}
                  onClick={() => {
                    void downloadPdf();
                  }}
                  type="button"
                >
                  Download PDF
                </button>
                <button
                  className="rounded-lg border border-white/20 px-4 py-2 text-sm font-semibold"
                  disabled={saving}
                  onClick={() => {
                    void trackEvent(selectedWorksheet.id, "bookmark");
                    setNotice("Bookmarked.");
                  }}
                  type="button"
                >
                  Bookmark
                </button>
                <button
                  className="rounded-lg border border-white/20 px-4 py-2 text-sm font-semibold"
                  disabled={saving}
                  onClick={() => {
                    void trackEvent(selectedWorksheet.id, "favorite");
                    setNotice("Favorited.");
                  }}
                  type="button"
                >
                  Favorite
                </button>
              </div>
            </div>
          ) : (
            <div className="p-4 text-sm text-slate-400">Select a worksheet to begin.</div>
          )}
        </FMPanel>
      </div>
    </div>
  );
}
