"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import DailyOpsPanel from "../../components/job-engine/DailyOpsPanel";
import JobCard from "../../components/job-engine/JobCard";
import { checkAndNudge } from "../../lib/job-engine/coachNudge";
import { logProofEvent } from "../../lib/job-engine/proofLogger";
import {
  loadJobs,
  seedResumeProfiles,
  updateJobStatus,
} from "../../lib/job-engine/storage";
import type { NormalizedJob } from "../../lib/job-engine/types";
import { hydrateDraftsForAuthenticatedUser } from "../../lib/fm-user-scope";

export default function JobEnginePage() {
  const router = useRouter();
  const [userId, setUserId] = useState("draft-local");
  const [jobs, setJobs] = useState<NormalizedJob[]>([]);
  const [coachMessage, setCoachMessage] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    void hydrateDraftsForAuthenticatedUser().then(async (authenticatedUserId) => {
      const nextUserId = authenticatedUserId ?? "draft-local";
      setUserId(nextUserId);
      await seedResumeProfiles(nextUserId);
      const loadedJobs = await loadJobs(nextUserId);
      setJobs(loadedJobs);
      const nudge = await checkAndNudge(nextUserId);
      setCoachMessage(nudge?.text ?? null);
      await logProofEvent(nextUserId, "searched", undefined, {
        title: "FM Job Engine",
        company: "Daily Ops",
      });
    });
  }, []);

  const refreshJobs = async () => {
    setJobs(await loadJobs(userId));
  };

  const handleOpen = async (job: NormalizedJob) => {
    await logProofEvent(userId, "opened", job.id, {
      title: job.title,
      company: job.company,
    });
    router.push(`/job-engine/kit/${job.id}`);
  };

  const handleMarkApplied = async (job: NormalizedJob) => {
    const confirmed = window.confirm(
      `Confirm you actually submitted the application for ${job.title} at ${job.company}.`,
    );

    if (!confirmed || !job.id) {
      return;
    }

    await updateJobStatus(userId, job.id, "APPLIED");
    await logProofEvent(userId, "applied", job.id, {
      title: job.title,
      company: job.company,
    });
    setNotice("Application marked applied and logged as proof.");
    await refreshJobs();
  };

  const handleSetFollowUp = async (job: NormalizedJob) => {
    const dueDate = window.prompt("Follow-up date (YYYY-MM-DD)");

    if (!dueDate || !job.id) {
      return;
    }

    await updateJobStatus(userId, job.id, "FOLLOW_UP_DUE", {
      follow_up_date: dueDate,
    });
    await logProofEvent(userId, "follow_up_set", job.id, {
      title: job.title,
      company: job.company,
      dueDate,
    });
    setNotice("Follow-up set and logged.");
    await refreshJobs();
  };

  const handleSkip = async (job: NormalizedJob) => {
    if (!job.id) {
      return;
    }

    await updateJobStatus(userId, job.id, "PASS");
    await logProofEvent(userId, "skipped", job.id, {
      title: job.title,
      company: job.company,
    });
    setNotice("Job moved to pass.");
    await refreshJobs();
  };

  return (
    <main className="px-5 py-8">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
        <DailyOpsPanel coachMessage={coachMessage} jobs={jobs} />

        {notice ? (
          <div className="rounded-2xl border border-[#00FF41]/20 bg-[#00FF41]/10 px-4 py-3 text-sm text-[#caffd5]">
            {notice}
          </div>
        ) : null}

        <section className="rounded-[1.9rem] border border-white/10 bg-[#0d0d0d]/95 p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#8dffad]">
                Scored Queue
              </p>
              <h2 className="mt-3 text-2xl font-black text-white">
                Strongest fit first
              </h2>
            </div>
            <p className="text-sm text-white/55">
              Springville, Utah County, and remote are the default lanes.
            </p>
          </div>

          <div className="mt-6 grid gap-4">
            {jobs.length ? (
              jobs.map((job) => (
                <JobCard
                  job={job}
                  key={job.id ?? `${job.company}-${job.title}`}
                  onMarkApplied={handleMarkApplied}
                  onOpen={handleOpen}
                  onSetFollowUp={handleSetFollowUp}
                  onSkip={handleSkip}
                />
              ))
            ) : (
              <div className="rounded-[1.35rem] border border-white/10 bg-black/35 p-5 text-sm text-white/60">
                No jobs are loaded yet. The local seed queue appears after the first client load.
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
