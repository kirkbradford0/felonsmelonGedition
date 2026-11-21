"use client";

import { loadJobs } from "./storage";

export type CoachMessage = {
  text: string;
  jobId?: string;
};

function daysBetween(value: string) {
  return (Date.now() - new Date(value).getTime()) / (1000 * 60 * 60 * 24);
}

export async function checkAndNudge(userId: string): Promise<CoachMessage | null> {
  const jobs = await loadJobs(userId);
  const openedAt = jobs
    .filter((job) => job.status === "APPLIED" || job.status === "KIT_READY")
    .map((job) => job.updated_at ?? job.created_at ?? new Date().toISOString())
    .sort()
    .at(-1);

  if (openedAt && daysBetween(openedAt) >= 3) {
    return {
      text: "You've got applications in motion. What's one follow-up you can make today?",
    };
  }

  const savedWithoutKit = jobs.filter((job) => job.status === "SAVED");

  if (savedWithoutKit.length >= 3) {
    return {
      text: `You've got ${savedWithoutKit.length} jobs saved. Want to build a quick kit for your strongest match?`,
    };
  }

  const today = new Date().toISOString().slice(0, 10);
  const due = jobs.find((job) => job.follow_up_date === today);

  if (due) {
    return {
      text: `Follow-up due: ${due.company} - ${due.title}. Here's your script.`,
      jobId: due.id,
    };
  }

  const strong = jobs.find((job) => (job.fit_score ?? 0) >= 8);

  if (strong) {
    return {
      text: "This one fits your background better than most. Don't overthink it.",
      jobId: strong.id,
    };
  }

  return null;
}
