import { logProofEvent } from "./proofLogger";
import type { ApplicationKit, FMUser, NormalizedJob, ResumeProfile } from "./types";

type AnthropicMessageResponse = {
  content?: Array<{
    type?: string;
    text?: string;
  }>;
};

const ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages";
const KIT_MODEL = "claude-sonnet-4-20250514";

const SYSTEM_PROMPT = `You are the FM Kit Engine inside Felon's Melon, a reentry platform for justice-impacted adults. Your job is to generate honest, grounded application materials. You do NOT invent credentials, inflate accomplishments, or use corporate language.

All output must be truthful, based only on the user profile provided.
All resume bullets must use strong action verbs.
Cover letters must follow the 3C format: Carrot -> Corroboration -> Close.
Cover letters must be under 200 words.
Never open with "I am writing to express my interest."
Use "Hiring Team" if no manager name is provided.
FM Notes must be plain, direct language - no hype, no fluff.`;

function buildUserPrompt(job: NormalizedJob, profile: ResumeProfile) {
  return `Job Title: ${job.title}
Company: ${job.company}
Job Description: ${job.raw_description}
Resume Profile: ${profile.display_name}
User Experience: ${JSON.stringify(profile.experience_bullets)}
User Skills: ${JSON.stringify(profile.skills)}
Red Flags Detected: ${JSON.stringify(job.red_flags ?? [])}
Recommended Action: ${job.recommended_action ?? "REVIEW"}

Generate:
1. resume_bullets (array of 5-7 strings)
2. cover_letter (string, under 200 words, 3C structure)
3. follow_up_script (string, 3 sentences, usable by text/email/phone)
4. fm_notes (string, 2-3 sentences plain language, "why this is worth your energy")

Return valid JSON only. No markdown. No preamble.`;
}

function extractText(data: AnthropicMessageResponse) {
  return (data.content ?? [])
    .map((item) => (item.type === "text" ? item.text ?? "" : ""))
    .join("")
    .trim();
}

function normalizeKit(value: Partial<ApplicationKit>, profile: ResumeProfile): ApplicationKit {
  const resumeBullets = Array.isArray(value.resume_bullets)
    ? value.resume_bullets.filter((item): item is string => typeof item === "string").slice(0, 7)
    : [];

  return {
    resume_bullets: resumeBullets.length
      ? resumeBullets
      : profile.experience_bullets.slice(0, 5),
    cover_letter:
      typeof value.cover_letter === "string" && value.cover_letter.trim()
        ? value.cover_letter.trim()
        : `Hiring Team,\n\nYour role lines up with direct experience from ${profile.display_name}. The strongest fit is practical follow-through: clear communication, documented process, and steady work without inflated claims.\n\nI can bring that same grounded approach to this role. Thank you for your time.`,
    follow_up_script:
      typeof value.follow_up_script === "string" && value.follow_up_script.trim()
        ? value.follow_up_script.trim()
        : "Hi, I wanted to follow up on my application. I am still interested and available to answer any questions. Thank you for taking a look.",
    fm_notes:
      typeof value.fm_notes === "string" && value.fm_notes.trim()
        ? value.fm_notes.trim()
        : "This is worth a look because it connects to experience already on your profile. Keep the application honest and focused.",
    resume_profile: profile.profile_key,
    generated_at: new Date().toISOString(),
  };
}

export async function generateKit(
  job: NormalizedJob,
  profile: ResumeProfile,
  user: FMUser,
): Promise<ApplicationKit> {
  let kit: ApplicationKit;

  if (!process.env.ANTHROPIC_API_KEY) {
    kit = normalizeKit({}, profile);
  } else {
    const response = await fetch(ANTHROPIC_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: KIT_MODEL,
        max_tokens: 1400,
        system: SYSTEM_PROMPT,
        messages: [
          {
            role: "user",
            content: buildUserPrompt(job, profile),
          },
        ],
      }),
    });

    if (!response.ok) {
      throw new Error(`Claude kit request failed with ${response.status}.`);
    }

    const data = (await response.json()) as AnthropicMessageResponse;
    const text = extractText(data);
    kit = normalizeKit(JSON.parse(text) as Partial<ApplicationKit>, profile);
  }

  await logProofEvent(user.id, "kit_generated", job.id, {
    title: job.title,
    company: job.company,
  });

  return {
    ...kit,
    job_id: job.id,
    user_id: user.id,
  };
}
