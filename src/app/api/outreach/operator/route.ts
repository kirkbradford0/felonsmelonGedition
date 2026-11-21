// Operator-only outreach endpoints (pilot). Everything requires the operator
// key; without FM_OPERATOR_KEY set the endpoint is disabled - there is no
// default key. All sends flow through the single dispatcher in fm-outreach.
import { NextResponse } from "next/server";
import {
  addLead,
  registerUnsubscribeToken,
  renderMessage,
  requestApproval,
  sendApproved,
  type OutreachWorld,
  type RenderedMessage,
} from "../../../../lib/fm-outreach";
import { outreachWorld } from "../../../../lib/fm-outreach-runtime";
import { handleReply, buildOperatorQueue } from "../../../../lib/fm-outreach-queue";

export const runtime = "nodejs";

// Single-instance pilot: the shared world + reviewed renders live in module
// memory (see fm-outreach-runtime.ts). Persisted stores are a documented
// pre-requisite before real sends go out.
const world: OutreachWorld = outreachWorld;

type ReviewedBatch = {
  campaignId: string;
  subject: string;
  intro: string;
  closing: string;
  rendered: RenderedMessage[];
};

// What the review screen showed. The send action replays EXACTLY this -
// the fingerprint check in dispatch will reject anything else.
const reviewedRenders = new Map<string, ReviewedBatch>();

function authorized(request: Request) {
  const key = request.headers.get("x-operator-key") ?? "";
  const expected = process.env.FM_OPERATOR_KEY ?? "";
  if (!expected || key !== expected) {
    return NextResponse.json(
      { ok: false, error: "Operator endpoints are disabled (set FM_OPERATOR_KEY to enable)." },
      { status: 403 },
    );
  }
  return null;
}

export async function POST(request: Request) {
  const gate = authorized(request);
  if (gate) {
    return gate;
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON." }, { status: 400 });
  }

  const payload = (body ?? {}) as {
    action?: string;
    email?: string;
    source?: string;
    sourceDate?: string;
    relevance?: string;
    geography?: string;
    campaignId?: string;
    leads?: Array<{ email?: string; source?: string; sourceDate?: string; relevance?: string; geography?: string }>;
    subject?: string;
    intro?: string;
    closing?: string;
    approvalToken?: string;
    fromEmail?: string;
    replySubject?: string;
    replyBody?: string;
  };

  const action = payload.action ?? "";
  const authorizedActions = ["add-lead", "review", "send", "reply", "queue"];

  if (!authorizedActions.includes(action)) {
    return NextResponse.json(
      { ok: false, error: "Unknown action - use add-lead | review | send | reply | queue." },
      { status: 400 },
    );
  }

  if (action === "add-lead") {
    if (!payload.email || !payload.source || !payload.relevance) {
      return NextResponse.json(
        { ok: false, error: "email, source, and relevance are all required (source evidence)." },
        { status: 400 },
      );
    }
    const added = addLead(world, {
      email: payload.email,
      source: payload.source,
      sourceDate: payload.sourceDate,
      relevance: payload.relevance,
      geography: payload.geography,
    });
    if ("rejected" in added) {
      return NextResponse.json({ ok: false, error: added.rejected }, { status: 409 });
    }
    return NextResponse.json({ ok: true, lead: added });
  }

  if (action === "review") {
    if (!payload.campaignId || !payload.leads?.length) {
      return NextResponse.json(
        { ok: false, error: "campaignId and leads are required." },
        { status: 400 },
      );
    }
    const leadIds: string[] = [];
    for (const lead of payload.leads) {
      if (!lead.email || !lead.source || !lead.relevance) {
        return NextResponse.json(
          { ok: false, error: "every lead needs email, source, and relevance evidence" },
          { status: 400 },
        );
      }
      const added = addLead(world, {
        email: lead.email,
        source: lead.source,
        sourceDate: lead.sourceDate,
        relevance: lead.relevance,
        geography: lead.geography,
      });
      if ("rejected" in added) {
        // Skip suppressed/dup rather than failing the whole review - but the
        // campaign then contains only the allowed recipients.
        continue;
      }
      leadIds.push(added.id);
    }
    if (!leadIds.length) {
      return NextResponse.json(
        { ok: false, error: "no eligible leads (all suppressed or rejected)" },
        { status: 409 },
      );
    }
    if (world.campaigns.get(payload.campaignId)) {
      // A campaign is re-reviewable after edits - replace the membership.
      world.campaigns.set(payload.campaignId, {
        id: payload.campaignId,
        name: payload.campaignId,
        leadIds,
        status: "ready",
        createdAt: new Date().toISOString(),
      });
    } else {
      world.campaigns.set(payload.campaignId, {
        id: payload.campaignId,
        name: payload.campaignId,
        leadIds,
        status: "ready",
        createdAt: new Date().toISOString(),
      });
    }
    const subject = payload.subject ?? "A free letter tool your team can pass along";
    const intro = payload.intro ?? "";
    const closing = payload.closing ?? "Either way, thank you for the work you do.";
    const rendered = leadIds.map((leadId) => {
      const lead = world.leads.get(leadId)!;
      const token = crypto.randomUUID().replace(/-/g, "");
      registerUnsubscribeToken(world, { token, email: lead.email, campaignId: payload.campaignId });
      return renderMessage({
        leadId,
        email: lead.email,
        subject,
        intro,
        closing,
        senderName: world.config.senderName,
        senderOrg: world.config.senderOrg,
        postalAddress: world.config.postalAddress,
        unsubscribeToken: token,
        unsubscribeUrlBase: world.config.unsubscribeUrlBase,
      });
    });
    const approval = requestApproval(world, payload.campaignId, { subject, body: intro, rendered });
    if ("rejected" in approval) {
      return NextResponse.json({ ok: false, error: approval.rejected }, { status: 400 });
    }
    reviewedRenders.set(payload.campaignId, {
      campaignId: payload.campaignId,
      subject,
      intro,
      closing,
      rendered,
    });
    return NextResponse.json({
      ok: true,
      rendered: rendered.map((message) => ({ to: message.to, subject: message.subject, body: message.body })),
      approvalToken: approval.token,
      expiresAt: approval.expiresAt,
      fingerprint: approval.fingerprint,
      note: "REAL DELIVERY IS BLOCKED in this pilot - sends run through the mock provider until real provider credentials + provider policy review are in place.",
    });
  }

  if (action === "send") {
    if (!payload.approvalToken || !payload.campaignId) {
      return NextResponse.json(
        { ok: false, error: "approvalToken and campaignId are required." },
        { status: 400 },
      );
    }
    const reviewed = reviewedRenders.get(payload.campaignId);
    if (!reviewed) {
      return NextResponse.json(
        { ok: false, error: "no reviewed render found for this campaign on this instance - re-run review" },
        { status: 409 },
      );
    }
    const send = sendApproved(
      world,
      payload.approvalToken,
      { subject: reviewed.subject, body: reviewed.intro, rendered: reviewed.rendered },
    );
    if (send.rejected) {
      return NextResponse.json({ ok: false, rejected: send.rejected }, { status: 409 });
    }
    return NextResponse.json({ ok: true, results: send.results });
  }

  if (action === "reply") {
    if (!payload.fromEmail) {
      return NextResponse.json({ ok: false, error: "fromEmail is required." }, { status: 400 });
    }
    const outcome = handleReply(world, {
      campaignId: payload.campaignId,
      toEmail: payload.fromEmail,
      fromEmail: payload.fromEmail,
      subject: payload.replySubject ?? "",
      body: payload.replyBody ?? "",
    });
    return NextResponse.json({ ok: true, outcome });
  }

  // action === "queue"
  return NextResponse.json({ ok: true, queue: buildOperatorQueue(world) });
}