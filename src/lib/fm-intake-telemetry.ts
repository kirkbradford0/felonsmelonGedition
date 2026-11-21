// SPARKY EDITION — Intake Behavioral Telemetry.
// Tracks question-level events: time, hesitation, revision, skip.
// Cloudflare handles network-level. We handle UX-level.
// Non-blocking — fires in the background, never affects the user experience.

import type { IntakeTelemetrySession, QuestionTelemetryEvent } from "../types/fm-deep-intake";

export class IntakeTelemetry {
  private session: IntakeTelemetrySession;
  private currentEvent: Partial<QuestionTelemetryEvent> | null = null;

  constructor(sessionId: string) {
    this.session = {
      sessionId,
      startedAt: Date.now(),
      events: [],
      track: null,
      layersCompleted: [],
    };
  }

  // Call when a question becomes visible
  questionShown(
    questionId: string,
    layer: 1 | 2 | 3,
    analyticsWeight: 1 | 2 | 3,
  ): void {
    // Finalize previous event if one is open
    if (this.currentEvent?.questionId && !this.currentEvent.submittedAt) {
      this.currentEvent.submittedAt = null;
      this.currentEvent.skipped = true;
      this.session.events.push(this.currentEvent as QuestionTelemetryEvent);
    }

    this.currentEvent = {
      questionId,
      layer,
      shownAt: Date.now(),
      firstInputAt: null,
      submittedAt: null,
      answerLength: 0,
      revisionCount: 0,
      skipped: false,
      analyticsWeight,
    };
  }

  // Call on first keystroke / first selection
  questionFirstInput(): void {
    if (!this.currentEvent) return;
    if (this.currentEvent.firstInputAt === null) {
      this.currentEvent.firstInputAt = Date.now();
    }
  }

  // Call on every change to track revision count and length
  questionChanged(currentLength: number): void {
    if (!this.currentEvent) return;
    if (this.currentEvent.firstInputAt === null) {
      this.currentEvent.firstInputAt = Date.now();
    }
    this.currentEvent.revisionCount = (this.currentEvent.revisionCount ?? 0) + 1;
    this.currentEvent.answerLength = currentLength;
  }

  // Call when user submits / advances past this question
  questionSubmitted(finalLength: number): void {
    if (!this.currentEvent) return;
    this.currentEvent.submittedAt = Date.now();
    this.currentEvent.answerLength = finalLength;
    this.currentEvent.skipped = finalLength === 0;
    this.session.events.push({ ...this.currentEvent } as QuestionTelemetryEvent);
    this.currentEvent = null;
  }

  // Call when user skips a question
  questionSkipped(): void {
    if (!this.currentEvent) return;
    this.currentEvent.submittedAt = Date.now();
    this.currentEvent.skipped = true;
    this.currentEvent.answerLength = 0;
    this.session.events.push({ ...this.currentEvent } as QuestionTelemetryEvent);
    this.currentEvent = null;
  }

  setTrack(track: string): void {
    this.session.track = track as IntakeTelemetrySession["track"];
  }

  layerCompleted(layer: 1 | 2 | 3): void {
    if (!this.session.layersCompleted.includes(layer)) {
      this.session.layersCompleted.push(layer);
    }
  }

  getSession(): IntakeTelemetrySession {
    return { ...this.session };
  }

  // ─── Derived analytics ─────────────────────────────────────────────────

  // Hesitation index: weighted ratio of slow/short responses on high-weight questions
  getHesitationIndex(): number {
    const highWeightEvents = this.session.events.filter(
      (e) => e.analyticsWeight >= 2 && e.shownAt && e.firstInputAt !== null,
    );
    if (!highWeightEvents.length) return 0;

    const hesitationScores = highWeightEvents.map((e) => {
      const timeToFirst = (e.firstInputAt ?? e.shownAt) - e.shownAt;
      const isLongPause = timeToFirst > 8000; // more than 8 seconds
      const isShortAnswer = e.answerLength < 20;
      return (isLongPause ? 1 : 0) + (isShortAnswer ? 0.5 : 0);
    });

    return hesitationScores.reduce((sum, s) => sum + s, 0) / hesitationScores.length;
  }

  // Momentum score: rolling average of time-on-question for consecutive answers
  getMomentumScore(): number {
    const answered = this.session.events.filter((e) => !e.skipped && e.submittedAt);
    if (answered.length < 3) return 0.5; // not enough data

    // Measure consistency of answering speed (lower variance = higher momentum)
    const times = answered.map(
      (e) => (e.submittedAt ?? e.shownAt) - e.shownAt,
    );
    const avg = times.reduce((sum, t) => sum + t, 0) / times.length;
    const variance =
      times.reduce((sum, t) => sum + Math.pow(t - avg, 2), 0) / times.length;
    const stdDev = Math.sqrt(variance);

    // Normalize: lower std deviation relative to avg = higher momentum
    const rawScore = Math.max(0, 1 - stdDev / avg);
    return Math.min(1, rawScore);
  }

  // Friction map: which questions took longest relative to their weight
  getFrictionMap(): Array<{ questionId: string; frictionScore: number }> {
    return this.session.events
      .filter((e) => e.submittedAt !== null)
      .map((e) => {
        const totalTime = (e.submittedAt ?? e.shownAt) - e.shownAt;
        const normalizedTime = totalTime / 1000; // seconds
        const frictionScore = (normalizedTime / 60) * e.analyticsWeight; // weighted by importance
        return { questionId: e.questionId, frictionScore };
      })
      .sort((a, b) => b.frictionScore - a.frictionScore);
  }

  // Serialize for POST to /api/analytics/intake-event
  toPayload(): Record<string, unknown> {
    return {
      sessionId: this.session.sessionId,
      startedAt: this.session.startedAt,
      track: this.session.track,
      layersCompleted: this.session.layersCompleted,
      eventCount: this.session.events.length,
      hesitationIndex: this.getHesitationIndex(),
      momentumScore: this.getMomentumScore(),
      frictionMap: this.getFrictionMap().slice(0, 5), // top 5 friction points
      events: this.session.events,
    };
  }
}

// ─── Fire-and-forget: POST telemetry to analytics endpoint ───────────────

export async function flushTelemetry(telemetry: IntakeTelemetry): Promise<void> {
  try {
    await fetch("/api/analytics/intake-event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(telemetry.toPayload()),
    });
  } catch {
    // Silent fail — telemetry is non-critical
  }
}
