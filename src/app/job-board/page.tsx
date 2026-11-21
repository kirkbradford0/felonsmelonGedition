import FMJobBoard from "../../components/fm/FMJobBoard";
import FMProductShell from "../../components/fm/FMProductShell";

export const metadata = {
  title: "Job Board | Felon's Melon",
  description: "Sample job-board layout. Live matched listings are not claimed here yet.",
};

// SAMPLE ONLY — not live scrapes. Do not present these as real openings.
const DEMO_JOBS = [
  {
    id: "job_001",
    title: "Operations Manager",
    company: "XYZ Distribution",
    location: "Chicago, IL",
    jobType: "full_time" as const,
    source: "indeed" as const,
    payMin: 45,
    payMax: 65,
    fitScore: 8,
    riskLevel: "LOW" as const,
    recommendedAction: "APPLY" as const,
    status: "SAVED" as const,
    redFlags: [],
  },
  {
    id: "job_002",
    title: "Warehouse Supervisor",
    company: "ABC Logistics",
    location: "Los Angeles, CA",
    jobType: "full_time" as const,
    source: "linkedin" as const,
    payMin: 50,
    payMax: 70,
    fitScore: 7,
    riskLevel: "LOW" as const,
    recommendedAction: "APPLY" as const,
    status: "KIT_READY" as const,
    redFlags: [],
  },
  {
    id: "job_003",
    title: "Production Assistant",
    company: "Media Corp Inc",
    location: "New York, NY",
    jobType: "contract" as const,
    source: "direct" as const,
    payMin: 35,
    payMax: 50,
    fitScore: 6,
    riskLevel: "MEDIUM" as const,
    recommendedAction: "REVIEW" as const,
    status: "SAVED" as const,
    redFlags: ["Short contract (3 months)", "Freelance/1099 arrangement"],
  },
  {
    id: "job_004",
    title: "Delivery Driver",
    company: "QuickShip",
    location: "Austin, TX",
    jobType: "full_time" as const,
    source: "indeed" as const,
    payMin: 40,
    payMax: 55,
    fitScore: 5,
    riskLevel: "MEDIUM" as const,
    recommendedAction: "REVIEW" as const,
    status: "SAVED" as const,
    redFlags: ["High turnover industry", "Physical demands"],
  },
  {
    id: "job_005",
    title: "Administrative Coordinator",
    company: "TechStart Solutions",
    location: "Remote",
    jobType: "full_time" as const,
    source: "linkedin" as const,
    payMin: 42,
    payMax: 58,
    fitScore: 9,
    riskLevel: "LOW" as const,
    recommendedAction: "APPLY" as const,
    status: "APPLIED" as const,
    redFlags: [],
    appliedAt: "2024-01-15",
  },
  {
    id: "job_006",
    title: "Construction Crew Lead",
    company: "BuildRight Contractors",
    location: "Denver, CO",
    jobType: "full_time" as const,
    source: "direct" as const,
    payMin: 55,
    payMax: 75,
    fitScore: 4,
    riskLevel: "HIGH" as const,
    recommendedAction: "SKIP" as const,
    status: "SAVED" as const,
    redFlags: ["High physical demands", "Outdoor work", "Safety risks"],
  },
];

export default function JobBoardPage() {
  return (
    <FMProductShell
      title="Job Board"
      description="Sample layout only. These roles are fixtures so you can see scoring and filters — not live openings."
      planStatus="free"
    >
      <p className="mb-6 rounded-md border border-[var(--fm-border)] bg-[var(--fm-surface)] px-4 py-3 text-sm leading-6 text-slate-300">
        Sample jobs. Not live listings. Sign in later for HyperJobs scored matches when that lane is actually wired.
      </p>
      <FMJobBoard jobs={DEMO_JOBS} />
    </FMProductShell>
  );
}
