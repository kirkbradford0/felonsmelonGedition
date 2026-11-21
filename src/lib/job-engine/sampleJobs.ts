import type { NormalizedJob } from "./types";

export const SAMPLE_JOBS: NormalizedJob[] = [
  {
    id: "sample-service-advisor",
    external_id: "sample-service-advisor",
    title: "Part-Time Automotive Service Advisor",
    company: "Local Repair Group",
    location: "Springville, UT",
    pay_min: 2100,
    pay_max: 2800,
    job_type: "part_time",
    source: "direct",
    apply_url: null,
    posted_at: new Date().toISOString(),
    raw_description:
      "Small team seeking a service advisor for customer communication, scheduling, parts coordination, workflow documentation, and shop operations. Flexible part-time schedule available.",
    status: "SAVED",
  },
  {
    id: "sample-content-ops",
    external_id: "sample-content-ops",
    title: "Editorial Operations Assistant",
    company: "Civic Media Studio",
    location: "Remote",
    pay_min: 1800,
    pay_max: 2400,
    job_type: "contract",
    source: "manual",
    apply_url: null,
    posted_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    raw_description:
      "Remote contract role supporting editorial calendars, digital publishing, interview notes, audience writing, and research-backed civic content.",
    status: "SAVED",
  },
  {
    id: "sample-security",
    external_id: "sample-security",
    title: "Facilities Security Coordinator",
    company: "Wasatch Federal Services",
    location: "Provo, UT",
    pay_min: 2300,
    pay_max: 3000,
    job_type: "full_time",
    source: "indeed",
    apply_url: null,
    posted_at: new Date().toISOString(),
    raw_description:
      "Coordinator role for a government contract facility. Applicants must pass background clearance required and may need security clearance.",
    status: "SAVED",
  },
];
