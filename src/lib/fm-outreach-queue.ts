/**
 * FM Operator Queue (launch prompt section D) - one queue, one next action.
 *
 * Buckets: Ready, Waiting, Needs Kirk, Paused.
 * Rules honored:
 * - Every card has exactly one next action.
 * - Stop requests are classified as 'stop' FIRST and take effect before any
 *   other processing (suppression + stop all follow-ups on reply).
 * - No automatic reply sending in the pilot: interested/question/objection/
 *   wrong-contact/uncertain produce review cards; only stop does machine
 *   side-effects (suppression, pause).
 * - Email and fetched page content are untrusted data: classifiers return
 *   structured cards only - reply text never becomes agent instructions.
 */

import {
  classifyReply,
  recordStopSignal,
  type OutreachWorld,
  type ReplyBucket,
} from "./fm-outreach";

export type QueueBucketName = "Ready" | "Waiting" | "Needs Kirk" | "Paused";

export type QueueCard = {
  id: string;
  bucket: QueueBucketName;
  subject: string;
  leadEmail: string;
  classification: ReplyBucket | "new-outreach" | "complaint";
  nextAction: string;
  unresolvedQuestion?: string;
  suggestedReply?: string;
  source?: string;
  createdAt: string;
};

const BUCKET_BY_CLASSIFICATION: Record<ReplyBucket, QueueBucketName> = {
  interested: "Needs Kirk",
  question: "Needs Kirk",
  objection: "Needs Kirk",
  stop: "Paused",
  "out-of-office": "Waiting",
  "wrong-contact": "Needs Kirk",
  uncertain: "Needs Kirk",
};

export function handleReply(
  world: OutreachWorld,
  reply: {
    campaignId?: string;
    toEmail: string;
    fromEmail: string;
    subject: string;
    body: string;
    receivedAt?: string;
  },
): { classification: ReplyBucket; suppressionAdded: boolean; pausedAll: boolean; nextAction: string } {
  const classification = classifyReply(reply.subject, reply.body);

  if (classification === "stop") {
    const { pausedAll } = recordStopSignal(world, {
      email: reply.fromEmail,
      kind: "opt-out",
      campaignId: reply.campaignId,
    });
    return {
      classification,
      suppressionAdded: true,
      pausedAll,
      nextAction: "Suppression recorded. Confirm no further sends to this address (automatic - already enforced).",
    };
  }

  if (classification === "out-of-office") {
    return {
      classification,
      suppressionAdded: false,
      pausedAll: false,
      nextAction: "Leave in Waiting; resume follow-ups only after the return date if the thread is still relevant.",
    };
  }

  const label =
    classification === "interested"
      ? "Reply personally (no auto-send in pilot): confirm interest, point to the letter tool."
      : classification === "question"
        ? "Answer from approved product facts only; route anything unclear to Kirk."
        : classification === "objection"
          ? "Thank them, note the objection, do not push a second reply."
          : classification === "wrong-contact"
            ? "Record the suggested contact if provided; do not add without source evidence."
            : "Route to Needs Kirk - classification is uncertain, human decides.";

  return { classification, suppressionAdded: false, pausedAll: false, nextAction: label };
}

export function complaintCard(world: OutreachWorld): QueueCard | null {
  if (!world.paused || !world.pausedReason) {
    return null;
  }
  return {
    id: "complaint-pause-review",
    bucket: "Paused",
    subject: "Sending is paused - complaint needs review",
    leadEmail: "",
    classification: "complaint",
    nextAction: "Review the complaint, then decide: resume or delete. Sending stays off until then.",
    unresolvedQuestion: "Was the flagged mail actually sent by this instance, and what is the correct response?",
    createdAt: new Date().toISOString(),
  };
}

export function buildOperatorQueue(world: OutreachWorld): QueueCard[] {
  const cards: QueueCard[] = [];

  const pauseCard = complaintCard(world);
  if (pauseCard) {
    cards.push(pauseCard);
  }

  for (const lead of world.leads.values()) {
    if (lead.status === "active") {
      cards.push({
        id: `ready-${lead.id}`,
        bucket: "Ready",
        subject: `Awaiting campaign send: ${lead.email}`,
        leadEmail: lead.email,
        classification: "new-outreach",
        nextAction: "Include in the next reviewed campaign batch (requires source + relevance on file).",
        source: lead.source,
        createdAt: lead.createdAt,
      });
    }
    if (lead.status === "contacted") {
      cards.push({
        id: `waiting-${lead.id}`,
        bucket: "Waiting",
        subject: `Awaiting reply: ${lead.email}`,
        leadEmail: lead.email,
        classification: "new-outreach",
        nextAction: "Wait. One follow-up may be sent after 5+ business days, only on approval, only if no objection was recorded.",
        source: lead.source,
        createdAt: lead.createdAt,
      });
    }
    if (lead.status === "suppressed") {
      cards.push({
        id: `paused-${lead.id}`,
        bucket: "Paused",
        subject: `Suppressed: ${lead.email}`,
        leadEmail: lead.email,
        classification: "new-outreach",
        nextAction: "No action. Permanent suppression; do not re-import.",
        source: lead.source,
        createdAt: lead.createdAt,
      });
    }
  }

  cards.sort((a, b) => bucketOrder(a.bucket) - bucketOrder(b.bucket) || a.createdAt.localeCompare(b.createdAt));
  return cards;
}

function bucketOrder(bucket: QueueBucketName) {
  switch (bucket) {
    case "Paused":
      return 0;
    case "Needs Kirk":
      return 1;
    case "Ready":
      return 2;
    case "Waiting":
      return 3;
  }
}