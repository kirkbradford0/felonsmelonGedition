"use client";

import { useEffect, useMemo, useState } from "react";
import type {
  FacilitatorStage,
  ProcessFacilitatorResponse,
  ProcessGroupRoom,
} from "../../lib/recovery-vault/types";
import { getRecoveryVaultAuthHeaders } from "../../lib/recovery-vault/client-api";
import { FMMetaPill, FMPanel, FMPanelHeader } from "../fm/FMProductPrimitives";

type GroupMembership = {
  room_id: string;
  status: "active" | "paused";
};

type GroupSession = {
  id: string;
  room_id: string;
  topic: string;
  starts_at: string;
  duration_minutes: number;
  status: "scheduled" | "live" | "completed" | "canceled";
  static?: boolean;
};

type GroupCheckin = {
  room_id: string;
  mood: number;
  stress: number;
  current_challenge: string | null;
  recent_win: string | null;
  created_at: string;
};

type GroupReflection = {
  room_id?: string;
  source_id: string;
  prompt: string;
  response: string;
  created_at: string;
};

type LoadState = "loading" | "ready" | "error";

const STAGES: Array<{ id: FacilitatorStage; label: string }> = [
  { id: "opening_checkin", label: "Opening Check-In" },
  { id: "guided_discussion", label: "Guided Discussion" },
  { id: "worksheet_integration", label: "Worksheet Integration" },
  { id: "weekly_challenge", label: "Weekly Challenge" },
  { id: "closing_reflection", label: "Closing Reflection" },
];

export default function RecoveryVaultGroups() {
  const [state, setState] = useState<LoadState>("loading");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [rooms, setRooms] = useState<ProcessGroupRoom[]>([]);
  const [memberships, setMemberships] = useState<GroupMembership[]>([]);
  const [sessions, setSessions] = useState<GroupSession[]>([]);
  const [checkins, setCheckins] = useState<GroupCheckin[]>([]);
  const [reflections, setReflections] = useState<GroupReflection[]>([]);
  const [selectedRoomId, setSelectedRoomId] = useState("");
  const [mood, setMood] = useState(3);
  const [stress, setStress] = useState(5);
  const [currentChallenge, setCurrentChallenge] = useState("");
  const [recentWin, setRecentWin] = useState("");
  const [facilitatorStage, setFacilitatorStage] = useState<FacilitatorStage>("opening_checkin");
  const [facilitatorOutput, setFacilitatorOutput] = useState<ProcessFacilitatorResponse | null>(null);
  const [saving, setSaving] = useState(false);
  const [closingReflection, setClosingReflection] = useState("");

  const load = async () => {
    setState("loading");
    setError("");

    try {
      const headers = await getRecoveryVaultAuthHeaders();
      const response = await fetch("/api/recovery-vault/groups", {
        headers,
        cache: "no-store",
      });
      const payload = (await response.json()) as {
        ok?: boolean;
        error?: string;
        rooms?: ProcessGroupRoom[];
        memberships?: GroupMembership[];
        sessions?: GroupSession[];
        checkins?: GroupCheckin[];
        reflections?: GroupReflection[];
      };

      if (!response.ok || !payload.ok) {
        throw new Error(payload.error || "Could not load process groups.");
      }

      const availableRooms = payload.rooms ?? [];
      setRooms(availableRooms);
      setMemberships(payload.memberships ?? []);
      setSessions(payload.sessions ?? []);
      setCheckins(payload.checkins ?? []);
      setReflections(payload.reflections ?? []);
      setSelectedRoomId((current) => current || availableRooms[0]?.id || "");
      setState("ready");
    } catch (issue) {
      setState("error");
      setError(issue instanceof Error ? issue.message : "Could not load process groups.");
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const membershipSet = useMemo(() => {
    return new Set(memberships.filter((item) => item.status === "active").map((item) => item.room_id));
  }, [memberships]);

  const selectedRoom = rooms.find((room) => room.id === selectedRoomId) ?? null;
  const roomSessions = sessions
    .filter((session) => session.room_id === selectedRoomId)
    .sort((a, b) => (a.starts_at < b.starts_at ? -1 : 1))
    .slice(0, 5);

  const roomCheckins = checkins.filter((item) => item.room_id === selectedRoomId).slice(0, 5);

  const joinRoom = async () => {
    if (!selectedRoom) {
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
          action: "join_room",
          roomId: selectedRoom.id,
        }),
      });
      const payload = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !payload.ok) {
        throw new Error(payload.error || "Could not join room.");
      }
      setNotice(`Joined ${selectedRoom.title}.`);
      await load();
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Could not join room.");
    } finally {
      setSaving(false);
    }
  };

  const submitCheckin = async () => {
    if (!selectedRoom) {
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
          action: "submit_checkin",
          roomId: selectedRoom.id,
          mood,
          stress,
          currentChallenge,
          recentWin,
        }),
      });
      const payload = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !payload.ok) {
        throw new Error(payload.error || "Could not save check-in.");
      }
      setNotice("Group check-in saved.");
      await load();
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Could not save check-in.");
    } finally {
      setSaving(false);
    }
  };

  const runFacilitator = async () => {
    if (!selectedRoom) {
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");
    try {
      const headers = await getRecoveryVaultAuthHeaders();
      const response = await fetch("/api/recovery-vault/facilitator", {
        method: "POST",
        headers,
        body: JSON.stringify({
          roomId: selectedRoom.id,
          stage: facilitatorStage,
          challenge: currentChallenge,
          win: recentWin,
          stress,
        }),
      });
      const payload = (await response.json()) as {
        ok?: boolean;
        error?: string;
        facilitator?: ProcessFacilitatorResponse;
      };
      if (!response.ok || !payload.ok || !payload.facilitator) {
        throw new Error(payload.error || "Could not generate facilitator guidance.");
      }
      setFacilitatorOutput(payload.facilitator);
      setNotice("AI facilitator guidance generated.");
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Could not generate facilitator guidance.");
    } finally {
      setSaving(false);
    }
  };

  const saveClosingReflection = async () => {
    if (!selectedRoom || !closingReflection.trim()) {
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
          action: "save_reflection",
          roomId: selectedRoom.id,
          prompt: "Closing reflection",
          response: closingReflection,
          visibility: "private",
        }),
      });
      const payload = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !payload.ok) {
        throw new Error(payload.error || "Could not save closing reflection.");
      }
      setNotice("Closing reflection saved.");
      setClosingReflection("");
      await load();
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Could not save closing reflection.");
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
      <div className="grid gap-4 xl:grid-cols-[0.9fr_1.1fr]">
        <FMPanel>
          <FMPanelHeader
            eyebrow="Process Group Rooms"
            title="Weekly AI-led recovery circles"
            description="Structured support without pretending to be licensed therapy."
          />
          <div className="grid gap-2 p-4">
            {rooms.map((room) => {
              const active = selectedRoomId === room.id;
              const joined = membershipSet.has(room.id);
              return (
                <button
                  className={`rounded-lg border p-3 text-left transition ${
                    active
                      ? "border-amber-300/50 bg-amber-300/10"
                      : "border-white/10 bg-black/20 hover:border-white/25"
                  }`}
                  key={room.id}
                  onClick={() => setSelectedRoomId(room.id)}
                  type="button"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-white">{room.title}</p>
                    {joined ? <FMMetaPill tone="green">Joined</FMMetaPill> : <FMMetaPill tone="blue">Open</FMMetaPill>}
                  </div>
                  <p className="mt-2 text-xs text-slate-400">{room.summary}</p>
                </button>
              );
            })}
          </div>
        </FMPanel>

        <FMPanel>
          <FMPanelHeader
            eyebrow="Session Workspace"
            title={selectedRoom?.title ?? "Select a room"}
            description="Opening check-in, guided discussion, worksheet integration, challenge, and close."
            right={<FMMetaPill tone="violet">AI facilitator</FMMetaPill>}
          />
          {selectedRoom ? (
            <div className="grid gap-3 p-4">
              <div className="flex flex-wrap gap-2">
                {selectedRoom.focusTopics.map((topic) => (
                  <FMMetaPill key={topic} tone="teal">
                    {topic}
                  </FMMetaPill>
                ))}
              </div>

              <div className="flex flex-wrap gap-2">
                {!membershipSet.has(selectedRoom.id) ? (
                  <button
                    className="rounded-lg bg-amber-300 px-4 py-2 text-sm font-black text-black"
                    disabled={saving}
                    onClick={() => {
                      void joinRoom();
                    }}
                    type="button"
                  >
                    Join room
                  </button>
                ) : (
                  <FMMetaPill tone="green">Membership active</FMMetaPill>
                )}
              </div>

              <div className="grid gap-2 md:grid-cols-2">
                <label className="grid gap-2">
                  <span className="text-xs uppercase tracking-[0.16em] text-slate-400">Mood (1-5)</span>
                  <input
                    className="rounded-lg border border-white/15 bg-black/25 px-3 py-2 text-sm text-white outline-none"
                    max={5}
                    min={1}
                    onChange={(event) => setMood(Number.parseInt(event.currentTarget.value || "3", 10))}
                    type="number"
                    value={mood}
                  />
                </label>
                <label className="grid gap-2">
                  <span className="text-xs uppercase tracking-[0.16em] text-slate-400">Stress (1-10)</span>
                  <input
                    className="rounded-lg border border-white/15 bg-black/25 px-3 py-2 text-sm text-white outline-none"
                    max={10}
                    min={1}
                    onChange={(event) => setStress(Number.parseInt(event.currentTarget.value || "5", 10))}
                    type="number"
                    value={stress}
                  />
                </label>
              </div>

              <label className="grid gap-2">
                <span className="text-xs uppercase tracking-[0.16em] text-slate-400">Current challenge</span>
                <textarea
                  className="min-h-20 rounded-lg border border-white/15 bg-black/25 px-3 py-2 text-sm text-white outline-none"
                  onChange={(event) => setCurrentChallenge(event.currentTarget.value)}
                  value={currentChallenge}
                />
              </label>
              <label className="grid gap-2">
                <span className="text-xs uppercase tracking-[0.16em] text-slate-400">Recent win</span>
                <textarea
                  className="min-h-20 rounded-lg border border-white/15 bg-black/25 px-3 py-2 text-sm text-white outline-none"
                  onChange={(event) => setRecentWin(event.currentTarget.value)}
                  value={recentWin}
                />
              </label>

              <div className="flex flex-wrap gap-2">
                <button
                  className="rounded-lg border border-white/20 px-4 py-2 text-sm font-semibold"
                  disabled={saving}
                  onClick={() => {
                    void submitCheckin();
                  }}
                  type="button"
                >
                  Save check-in
                </button>
              </div>

              <div className="rounded-lg border border-white/10 bg-black/20 p-3">
                <label className="grid gap-2">
                  <span className="text-xs uppercase tracking-[0.16em] text-slate-400">Facilitator stage</span>
                  <select
                    className="rounded-lg border border-white/15 bg-black/25 px-3 py-2 text-sm text-white outline-none"
                    onChange={(event) => setFacilitatorStage(event.currentTarget.value as FacilitatorStage)}
                    value={facilitatorStage}
                  >
                    {STAGES.map((stage) => (
                      <option key={stage.id} value={stage.id}>
                        {stage.label}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  className="mt-3 rounded-lg bg-emerald-300 px-4 py-2 text-sm font-black text-black"
                  disabled={saving}
                  onClick={() => {
                    void runFacilitator();
                  }}
                  type="button"
                >
                  Generate facilitator guidance
                </button>
              </div>

              {facilitatorOutput ? (
                <div className="rounded-lg border border-emerald-300/30 bg-emerald-300/10 p-4">
                  <p className="text-xs uppercase tracking-[0.16em] text-emerald-100">{facilitatorOutput.stage}</p>
                  <p className="mt-2 text-sm leading-7 text-emerald-50">{facilitatorOutput.guidance}</p>
                  <p className="mt-3 text-sm text-emerald-100">
                    <strong>Regulation move:</strong> {facilitatorOutput.regulationMove}
                  </p>
                  <p className="mt-2 text-sm text-emerald-100">
                    <strong>Reflection prompt:</strong> {facilitatorOutput.reflectionPrompt}
                  </p>
                  <p className="mt-2 text-sm text-emerald-100">
                    <strong>Weekly challenge:</strong> {facilitatorOutput.challenge}
                  </p>
                </div>
              ) : null}

              <label className="grid gap-2">
                <span className="text-xs uppercase tracking-[0.16em] text-slate-400">Closing reflection</span>
                <textarea
                  className="min-h-20 rounded-lg border border-white/15 bg-black/25 px-3 py-2 text-sm text-white outline-none"
                  onChange={(event) => setClosingReflection(event.currentTarget.value)}
                  placeholder="What are you taking from this session?"
                  value={closingReflection}
                />
              </label>
              <button
                className="rounded-lg border border-white/20 px-4 py-2 text-sm font-semibold"
                disabled={saving}
                onClick={() => {
                  void saveClosingReflection();
                }}
                type="button"
              >
                Save closing reflection
              </button>

              {notice ? <p className="text-sm text-emerald-200">{notice}</p> : null}
              {error ? <p className="text-sm text-red-200">{error}</p> : null}
            </div>
          ) : (
            <div className="p-4 text-sm text-slate-400">Select a room to begin.</div>
          )}
        </FMPanel>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <FMPanel>
          <FMPanelHeader
            eyebrow="Upcoming sessions"
            title="Weekly schedule"
            description="Live and scheduled process group sessions."
          />
          <div className="grid gap-2 p-4">
            {roomSessions.length ? (
              roomSessions.map((session) => (
                <div className="rounded-lg border border-white/10 bg-black/20 p-3" key={session.id}>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-white">{session.topic}</p>
                    <FMMetaPill tone={session.status === "live" ? "green" : "blue"}>{session.status}</FMMetaPill>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">{new Date(session.starts_at).toLocaleString()}</p>
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-400">No upcoming sessions in this room yet.</p>
            )}
          </div>
        </FMPanel>

        <FMPanel>
          <FMPanelHeader
            eyebrow="Check-in history"
            title="Recent process logs"
            description="Structured proof of participation and emotional processing."
          />
          <div className="grid gap-2 p-4">
            {roomCheckins.length ? (
              roomCheckins.map((entry) => (
                <div className="rounded-lg border border-white/10 bg-black/20 p-3" key={`${entry.created_at}-${entry.mood}`}>
                  <p className="text-xs text-slate-400">{new Date(entry.created_at).toLocaleString()}</p>
                  <p className="mt-1 text-sm text-white">
                    Mood {entry.mood}/5 · Stress {entry.stress}/10
                  </p>
                  {entry.current_challenge ? <p className="mt-1 text-xs text-slate-300">Challenge: {entry.current_challenge}</p> : null}
                  {entry.recent_win ? <p className="mt-1 text-xs text-slate-300">Win: {entry.recent_win}</p> : null}
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-400">No check-ins saved yet.</p>
            )}
          </div>
        </FMPanel>
      </div>

      <FMPanel>
        <FMPanelHeader
          eyebrow="Saved reflections"
          title="Process notes archive"
          description="Private, structured reflection records."
        />
        <div className="grid gap-2 p-4 md:grid-cols-2">
          {reflections.slice(0, 8).map((entry) => (
            <div className="rounded-lg border border-white/10 bg-black/20 p-3" key={`${entry.source_id}-${entry.created_at}`}>
              <p className="text-xs text-slate-400">{new Date(entry.created_at).toLocaleString()}</p>
              <p className="mt-1 text-xs uppercase tracking-[0.14em] text-slate-400">{entry.prompt}</p>
              <p className="mt-2 text-sm text-slate-200">{entry.response}</p>
            </div>
          ))}
          {!reflections.length ? <p className="text-sm text-slate-400">No reflections saved yet.</p> : null}
        </div>
      </FMPanel>
    </div>
  );
}
