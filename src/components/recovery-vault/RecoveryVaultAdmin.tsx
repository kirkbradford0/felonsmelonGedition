"use client";

import { FormEvent, useEffect, useState } from "react";
import { PROCESS_GROUP_ROOMS } from "../../lib/recovery-vault/catalog";
import { getRecoveryVaultAuthHeaders } from "../../lib/recovery-vault/client-api";
import { FMMetaPill, FMPanel, FMPanelHeader } from "../fm/FMProductPrimitives";

type AdminAsset = {
  id: string;
  asset_type: "worksheet" | "module" | "group" | "bundle";
  slug: string;
  title: string;
  status: "draft" | "published";
  created_at: string;
  updated_at: string;
};

type AdminAnalytics = {
  worksheetCompletions: number;
  moduleCompletions: number;
  groupCheckins: number;
  purchaseEvents: number;
  conversionEstimate: number;
};

type LoadState = "loading" | "ready" | "error";

export default function RecoveryVaultAdmin() {
  const [state, setState] = useState<LoadState>("loading");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [assets, setAssets] = useState<AdminAsset[]>([]);
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [assetType, setAssetType] = useState<"worksheet" | "module" | "group" | "bundle">("worksheet");
  const [slug, setSlug] = useState("");
  const [title, setTitle] = useState("");
  const [payload, setPayload] = useState("{\n  \"summary\": \"\"\n}");
  const [groupRoomId, setGroupRoomId] = useState(PROCESS_GROUP_ROOMS[0]?.id ?? "");
  const [groupTopic, setGroupTopic] = useState("Weekly process session");
  const [groupStartsAt, setGroupStartsAt] = useState("");
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setState("loading");
    setError("");
    try {
      const headers = await getRecoveryVaultAuthHeaders();
      const response = await fetch("/api/recovery-vault/admin", {
        headers,
        cache: "no-store",
      });
      const data = (await response.json()) as {
        ok?: boolean;
        error?: string;
        assets?: AdminAsset[];
        analytics?: AdminAnalytics;
      };
      if (!response.ok || !data.ok) {
        throw new Error(data.error || "Could not load admin panel.");
      }
      setAssets(data.assets ?? []);
      setAnalytics(data.analytics ?? null);
      setState("ready");
    } catch (issue) {
      setState("error");
      setError(issue instanceof Error ? issue.message : "Could not load admin panel.");
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const createAsset = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const parsedPayload = JSON.parse(payload) as Record<string, unknown>;
      const headers = await getRecoveryVaultAuthHeaders();
      const response = await fetch("/api/recovery-vault/admin", {
        method: "POST",
        headers,
        body: JSON.stringify({
          action: "create_asset",
          assetType,
          slug,
          title,
          payload: parsedPayload,
        }),
      });
      const data = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !data.ok) {
        throw new Error(data.error || "Could not create asset.");
      }
      setNotice("Draft asset created.");
      setSlug("");
      setTitle("");
      await load();
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Could not create asset.");
    } finally {
      setSaving(false);
    }
  };

  const publishAsset = async (assetId: string) => {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const headers = await getRecoveryVaultAuthHeaders();
      const response = await fetch("/api/recovery-vault/admin", {
        method: "POST",
        headers,
        body: JSON.stringify({
          action: "publish_asset",
          assetId,
        }),
      });
      const data = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !data.ok) {
        throw new Error(data.error || "Could not publish asset.");
      }
      setNotice("Asset published.");
      await load();
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Could not publish asset.");
    } finally {
      setSaving(false);
    }
  };

  const scheduleSession = async () => {
    if (!groupRoomId || !groupTopic.trim() || !groupStartsAt.trim()) {
      setError("Room, topic, and start time are required.");
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");
    try {
      const headers = await getRecoveryVaultAuthHeaders();
      const response = await fetch("/api/recovery-vault/groups", {
        method: "POST",
        headers,
        body: JSON.stringify({
          action: "schedule_session",
          roomId: groupRoomId,
          topic: groupTopic,
          startsAt: new Date(groupStartsAt).toISOString(),
          durationMinutes: 60,
        }),
      });
      const data = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !data.ok) {
        throw new Error(data.error || "Could not schedule session.");
      }
      setNotice("Session scheduled.");
      await load();
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Could not schedule session.");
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
      <div className="grid gap-4 md:grid-cols-5">
        <FMPanel className="p-4">
          <p className="text-xs uppercase tracking-[0.16em] text-slate-400">Worksheet completions</p>
          <p className="mt-2 text-3xl font-black text-white">{analytics?.worksheetCompletions ?? 0}</p>
        </FMPanel>
        <FMPanel className="p-4">
          <p className="text-xs uppercase tracking-[0.16em] text-slate-400">Module completions</p>
          <p className="mt-2 text-3xl font-black text-white">{analytics?.moduleCompletions ?? 0}</p>
        </FMPanel>
        <FMPanel className="p-4">
          <p className="text-xs uppercase tracking-[0.16em] text-slate-400">Group check-ins</p>
          <p className="mt-2 text-3xl font-black text-white">{analytics?.groupCheckins ?? 0}</p>
        </FMPanel>
        <FMPanel className="p-4">
          <p className="text-xs uppercase tracking-[0.16em] text-slate-400">Purchase events</p>
          <p className="mt-2 text-3xl font-black text-white">{analytics?.purchaseEvents ?? 0}</p>
        </FMPanel>
        <FMPanel className="p-4">
          <p className="text-xs uppercase tracking-[0.16em] text-slate-400">Conversion estimate</p>
          <p className="mt-2 text-3xl font-black text-white">{analytics?.conversionEstimate ?? 0}%</p>
        </FMPanel>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_1fr]">
        <FMPanel>
          <FMPanelHeader
            eyebrow="Asset Builder"
            title="Create worksheets, modules, groups, and bundles"
            description="Admin payloads are stored as JSON for scalable expansion."
          />
          <form className="grid gap-3 p-4" onSubmit={createAsset}>
            <label className="grid gap-2">
              <span className="text-xs uppercase tracking-[0.16em] text-slate-400">Asset type</span>
              <select
                className="rounded-lg border border-white/15 bg-black/25 px-3 py-2 text-sm text-white outline-none"
                onChange={(event) =>
                  setAssetType(event.currentTarget.value as "worksheet" | "module" | "group" | "bundle")
                }
                value={assetType}
              >
                <option value="worksheet">Worksheet</option>
                <option value="module">Module</option>
                <option value="group">Group</option>
                <option value="bundle">Bundle</option>
              </select>
            </label>
            <label className="grid gap-2">
              <span className="text-xs uppercase tracking-[0.16em] text-slate-400">Slug</span>
              <input
                className="rounded-lg border border-white/15 bg-black/25 px-3 py-2 text-sm text-white outline-none"
                onChange={(event) => setSlug(event.currentTarget.value)}
                placeholder="identity-bridge-v2"
                value={slug}
              />
            </label>
            <label className="grid gap-2">
              <span className="text-xs uppercase tracking-[0.16em] text-slate-400">Title</span>
              <input
                className="rounded-lg border border-white/15 bg-black/25 px-3 py-2 text-sm text-white outline-none"
                onChange={(event) => setTitle(event.currentTarget.value)}
                placeholder="Identity Bridge Builder v2"
                value={title}
              />
            </label>
            <label className="grid gap-2">
              <span className="text-xs uppercase tracking-[0.16em] text-slate-400">Payload JSON</span>
              <textarea
                className="min-h-32 rounded-lg border border-white/15 bg-black/25 px-3 py-2 font-mono text-xs text-white outline-none"
                onChange={(event) => setPayload(event.currentTarget.value)}
                value={payload}
              />
            </label>
            <button
              className="rounded-lg bg-amber-300 px-4 py-2 text-sm font-black text-black"
              disabled={saving}
              type="submit"
            >
              Create draft asset
            </button>
          </form>
        </FMPanel>

        <FMPanel>
          <FMPanelHeader
            eyebrow="Group Scheduler"
            title="Schedule live AI process sessions"
            description="Creates sessions in the process-group schedule layer."
          />
          <div className="grid gap-3 p-4">
            <label className="grid gap-2">
              <span className="text-xs uppercase tracking-[0.16em] text-slate-400">Room</span>
              <select
                className="rounded-lg border border-white/15 bg-black/25 px-3 py-2 text-sm text-white outline-none"
                onChange={(event) => setGroupRoomId(event.currentTarget.value)}
                value={groupRoomId}
              >
                {PROCESS_GROUP_ROOMS.map((room) => (
                  <option key={room.id} value={room.id}>
                    {room.title}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-2">
              <span className="text-xs uppercase tracking-[0.16em] text-slate-400">Topic</span>
              <input
                className="rounded-lg border border-white/15 bg-black/25 px-3 py-2 text-sm text-white outline-none"
                onChange={(event) => setGroupTopic(event.currentTarget.value)}
                value={groupTopic}
              />
            </label>
            <label className="grid gap-2">
              <span className="text-xs uppercase tracking-[0.16em] text-slate-400">Start date/time</span>
              <input
                className="rounded-lg border border-white/15 bg-black/25 px-3 py-2 text-sm text-white outline-none"
                onChange={(event) => setGroupStartsAt(event.currentTarget.value)}
                type="datetime-local"
                value={groupStartsAt}
              />
            </label>
            <button
              className="rounded-lg border border-white/20 px-4 py-2 text-sm font-semibold"
              disabled={saving}
              onClick={() => {
                void scheduleSession();
              }}
              type="button"
            >
              Schedule session
            </button>
          </div>
        </FMPanel>
      </div>

      <FMPanel>
        <FMPanelHeader
          eyebrow="Asset Registry"
          title="Drafts and published assets"
          description="Publish assets to make them available across worksheets, modules, and process groups."
        />
        <div className="grid gap-2 p-4">
          {assets.length ? (
            assets.map((asset) => (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/10 bg-black/20 p-3" key={asset.id}>
                <div>
                  <p className="text-sm font-semibold text-white">{asset.title}</p>
                  <p className="mt-1 text-xs text-slate-400">
                    {asset.asset_type} · {asset.slug}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <FMMetaPill tone={asset.status === "published" ? "green" : "yellow"}>
                    {asset.status}
                  </FMMetaPill>
                  {asset.status !== "published" ? (
                    <button
                      className="rounded-md border border-white/20 px-3 py-1.5 text-xs font-semibold"
                      disabled={saving}
                      onClick={() => {
                        void publishAsset(asset.id);
                      }}
                      type="button"
                    >
                      Publish
                    </button>
                  ) : null}
                </div>
              </div>
            ))
          ) : (
            <p className="text-sm text-slate-400">No admin assets yet.</p>
          )}
          {notice ? <p className="text-sm text-emerald-200">{notice}</p> : null}
          {error ? <p className="text-sm text-red-200">{error}</p> : null}
        </div>
      </FMPanel>
    </div>
  );
}
