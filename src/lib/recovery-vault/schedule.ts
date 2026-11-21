import type { ProcessGroupRoom } from "./types";

export function getNextWeeklySessionIso(room: ProcessGroupRoom, now = new Date()) {
  const next = new Date(now);
  next.setUTCMinutes(0, 0, 0);
  next.setUTCHours(room.weeklyHourUtc);

  const currentDay = next.getUTCDay();
  let dayOffset = room.weeklyDay - currentDay;
  if (dayOffset < 0 || (dayOffset === 0 && next <= now)) {
    dayOffset += 7;
  }

  next.setUTCDate(next.getUTCDate() + dayOffset);
  return next.toISOString();
}

export function isSessionLive(startsAtIso: string, durationMinutes = 60, now = new Date()) {
  const start = new Date(startsAtIso).getTime();
  const end = start + durationMinutes * 60 * 1000;
  const current = now.getTime();
  return current >= start && current <= end;
}
