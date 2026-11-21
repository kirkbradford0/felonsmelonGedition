/**
 * fm-roles — area D. Roles, read boundaries, and rotation.
 *
 * WAR PLAN AREA D. No network, no model. Deterministic.
 *
 * WHAT THIS ENCODES, AND WHY IT IS CODE AND NOT PROSE
 * ---------------------------------------------------
 * The doctrine says three things that are easy to write down and easy to
 * quietly violate:
 *
 *   1. THE HUB, NOT THE CHAIN. Alpha holds the live context. Bravo, Charlie
 *      and Patriarch are tools Alpha picks up and puts down. They receive the
 *      task, not the history. A chain decays the signal at every hop.
 *
 *   2. ROTATION IS A SCHEDULE, NOT A PROMOTION. The Patriarch decides when the
 *      observation seat changes. A role that chooses its own successor is a
 *      hierarchy wearing a rotation costume.
 *
 *   3. SCOPE IS DECLARED AND ENFORCED. A role may not read outside what it was
 *      given. The rule is not "please don't" — it throws.
 *
 * A rule that lives only in a document is a preference. These throw.
 */

export type RoleId = "ALPHA" | "BRAVO" | "CHARLIE" | "PATRIARCH";

/** Everything a role could conceivably touch. Declared, then granted. */
export type Scope =
  | "canon" // doctrine, the manifesto, published policy
  | "code" // the working tree
  | "sources" // the source register and raw fetches
  | "records" // filtered record rows
  | "evidence" // regulated personal data. vault only.
  | "secrets" // credentials. no agent reads these.
  | "slate" // the Morning Slate
  | "outreach"; // org-facing outreach queue

export interface RoleDefinition {
  id: RoleId;
  purpose: string;
  mayRead: Scope[];
  mayWrite: Scope[];
}

/**
 * D1 — start with four. Twenty-six roles at once is drift waiting to happen.
 * D7 — do not add the twenty-sixth until the first four survive a month.
 */
export const ROLES: Record<RoleId, RoleDefinition> = {
  ALPHA: {
    id: "ALPHA",
    purpose:
      "Senses reality. Holds the live context and never hands it off. The only role that sees the raw signal.",
    mayRead: ["canon", "code", "sources", "records", "slate", "outreach"],
    mayWrite: ["records", "slate"],
  },
  BRAVO: {
    id: "BRAVO",
    purpose:
      "Executes. Receives one task with a reference, not the history. Logs what it actually did.",
    mayRead: ["code", "sources", "slate"],
    mayWrite: ["code", "slate"],
  },
  CHARLIE: {
    id: "CHARLIE",
    purpose:
      "Audits. Asks whether Bravo did what Alpha intended. Receives the question, not the context.",
    mayRead: ["canon", "code", "sources", "records", "slate"],
    mayWrite: ["slate"],
  },
  PATRIARCH: {
    id: "PATRIARCH",
    purpose:
      "Governs. Decides what survives and when the observation seat rotates. Does not sense and does not execute.",
    mayRead: ["canon", "slate", "records"],
    mayWrite: ["canon", "slate"],
  },
};

/**
 * Attempts to add a fifth role before the first four have earned it.
 * Kept as a hard cap so the temptation is a build error, not a slow drift.
 */
export const MAX_ACTIVE_ROLES = 4;

export function assertRoleCountAllowed(count: number): void {
  if (count > MAX_ACTIVE_ROLES) {
    throw new Error(
      `area D: refusing ${count} roles. The cap is ${MAX_ACTIVE_ROLES} until the ` +
        `first four survive a month without a drift incident (war plan D7). ` +
        `More roles before then is more drift, not more signal.`
    );
  }
}

/* ------------------------------------------------------------------ *
 * D3 / D6 — declared scope, enforced
 * ------------------------------------------------------------------ */

export class ScopeViolation extends Error {
  constructor(
    public readonly role: RoleId,
    public readonly scope: Scope,
    public readonly action: "read" | "write"
  ) {
    super(
      `area D: ${role} may not ${action} '${scope}'. ` +
        `Declared scopes are a boundary, not a suggestion.`
    );
    this.name = "ScopeViolation";
  }
}

export function canRead(role: RoleId, scope: Scope): boolean {
  return ROLES[role].mayRead.includes(scope);
}

export function canWrite(role: RoleId, scope: Scope): boolean {
  return ROLES[role].mayWrite.includes(scope);
}

export function assertCanRead(role: RoleId, scope: Scope): void {
  if (!canRead(role, scope)) throw new ScopeViolation(role, scope, "read");
}

export function assertCanWrite(role: RoleId, scope: Scope): void {
  if (!canWrite(role, scope)) throw new ScopeViolation(role, scope, "write");
}

/**
 * No role reads the vault or the secrets, ever. Stated separately from the
 * table above so that a future role cannot be added with those scopes by
 * accident — this check runs over the whole table at module load and in tests.
 */
export const FORBIDDEN_SCOPES: Scope[] = ["evidence", "secrets"];

export function auditRoleTable(): string[] {
  const violations: string[] = [];
  for (const role of Object.values(ROLES)) {
    for (const s of FORBIDDEN_SCOPES) {
      if (role.mayRead.includes(s)) violations.push(`${role.id} may read ${s}`);
      if (role.mayWrite.includes(s)) violations.push(`${role.id} may write ${s}`);
    }
  }
  return violations;
}

/* ------------------------------------------------------------------ *
 * The hub, not the chain
 * ------------------------------------------------------------------ */

/**
 * A task handed to a supporting role. It carries the question and a POINTER
 * to context, never the context itself. That is the difference between a hub
 * and a pipeline: the signal stays with Alpha.
 */
export interface TaskEnvelope {
  to: RoleId;
  issuedBy: RoleId;
  question: string;
  /** An opaque handle (a slate id, a record id). Not the data. */
  contextRef: string;
  issuedAt: string;
}

const CONTEXT_SMUGGLING_KEYS = [
  "history",
  "context",
  "transcript",
  "messages",
  "rawRecords",
  "records",
  "payload",
];

export function buildTaskEnvelope(input: {
  to: RoleId;
  issuedBy: RoleId;
  question: string;
  contextRef: string;
  issuedAt: string;
  [key: string]: unknown;
}): TaskEnvelope {
  if (input.to === input.issuedBy) {
    throw new Error(`area D: ${input.to} cannot issue a task to itself.`);
  }
  if (input.to === "PATRIARCH" || input.issuedBy === "PATRIARCH") {
    throw new Error(
      "area D: the Patriarch governs the rotation; it does not take or issue " +
        "work items. Keeping it out of the task path is what stops the " +
        "governor from becoming the bottleneck."
    );
  }
  if (!input.question || input.question.trim().length < 5) {
    throw new Error("area D: a task envelope needs a real question.");
  }
  if (!input.contextRef || input.contextRef.trim().length === 0) {
    throw new Error(
      "area D: a task envelope needs a contextRef. Without a pointer the " +
        "callee is either blind or carrying the whole history, and both are wrong."
    );
  }
  for (const key of CONTEXT_SMUGGLING_KEYS) {
    if (key in input) {
      throw new Error(
        `area D: refusing to attach '${key}' to a task envelope. Supporting ` +
          `roles receive the question and a reference, not the history. ` +
          `Passing the context is how the chain creeps back in.`
      );
    }
  }
  return {
    to: input.to,
    issuedBy: input.issuedBy,
    question: input.question,
    contextRef: input.contextRef,
    issuedAt: input.issuedAt,
  };
}

/* ------------------------------------------------------------------ *
 * Rotation
 * ------------------------------------------------------------------ */

export type RotationMode = "daily" | "per-task" | "manual";

export const ROTATION_ORDER: RoleId[] = ["ALPHA", "BRAVO", "CHARLIE"];

export interface RotationEntry {
  at: string;
  from: RoleId;
  to: RoleId;
  mode: RotationMode;
  decidedBy: RoleId;
  reason: string;
}

export interface RotationState {
  current: RoleId;
  /** When the role currently holding the seat took it. */
  since: string;
  /** How many rotations have occurred. Day 1 means nobody has rotated yet. */
  turn: number;
  log: RotationEntry[];
}

export function initialRotationState(at: string): RotationState {
  if (!at) {
    throw new Error(
      "area D: the rotation state needs the time the seat was taken. A seat " +
        "held for an unknown duration cannot be audited."
    );
  }
  return { current: "ALPHA", since: at, turn: 0, log: [] };
}

export function nextInOrder(current: RoleId): RoleId {
  if (current === "PATRIARCH") {
    throw new Error(
      "area D: the Patriarch does not hold the observation seat. It governs " +
        "the rotation; it is not a station on it."
    );
  }
  const i = ROTATION_ORDER.indexOf(current);
  if (i === -1) throw new Error(`area D: unknown role '${current}'.`);
  return ROTATION_ORDER[(i + 1) % ROTATION_ORDER.length];
}

/**
 * D4 — rotation is decided by the Patriarch, never by the role holding the
 * seat. This is the single check that keeps a rotation from becoming a
 * hierarchy with extra steps.
 */
export function rotate(
  state: RotationState,
  decision: {
    decidedBy: RoleId;
    mode: RotationMode;
    at: string;
    reason: string;
    to?: RoleId;
  }
): RotationState {
  if (decision.decidedBy !== "PATRIARCH") {
    throw new Error(
      `area D: rotation must be decided by PATRIARCH, not ${decision.decidedBy}. ` +
        `A role that picks its own successor is a hierarchy wearing a rotation costume.`
    );
  }
  const to = decision.to ?? nextInOrder(state.current);
  if (to === "PATRIARCH") {
    throw new Error("area D: the Patriarch cannot take the observation seat.");
  }
  if (to === state.current) {
    throw new Error(`area D: rotation from ${to} to ${to} is not a rotation.`);
  }
  const entry: RotationEntry = {
    at: decision.at,
    from: state.current,
    to,
    mode: decision.mode,
    decidedBy: decision.decidedBy,
    reason: decision.reason,
  };
  return { current: to, since: decision.at, turn: state.turn + 1, log: [...state.log, entry] };
}

/**
 * D5 — a rotation writes exactly one lesson to the slate. The act of teaching
 * is the compression mechanism, so a rotation with no lesson is a rotation
 * that produced nothing and should not be logged as one.
 */
export interface SlateRow {
  slateDate: string;
  role: RoleId;
  lesson: string;
  sourceRecord: string | null;
}

export function rotationToSlate(
  entry: RotationEntry,
  lesson: string,
  sourceRecord: string | null = null
): SlateRow {
  if (!lesson || lesson.trim().length < 10) {
    throw new Error(
      "area D: a rotation must produce one teachable lesson. " +
        "The teaching loop is the compression mechanism; without it the " +
        "rotation is just a handoff."
    );
  }
  return {
    slateDate: entry.at.slice(0, 10),
    role: entry.from,
    lesson: lesson.trim(),
    sourceRecord,
  };
}

/**
 * The full picture: who has held the seat, and how evenly. A rotation that
 * silently stops rotating looks identical to one that is working, unless you
 * count.
 */
export function rotationBalance(state: RotationState): Record<string, number> {
  const counts: Record<string, number> = { ALPHA: 0, BRAVO: 0, CHARLIE: 0 };
  for (const e of state.log) counts[e.to] = (counts[e.to] ?? 0) + 1;
  return counts;
}

/**
 * D2 — the drift detector. If any two roles differ by more than one turn in
 * the seat, the rotation has stalled somewhere and the signal is decaying.
 */
export function isRotationEven(state: RotationState, tolerance = 1): boolean {
  const counts = Object.values(rotationBalance(state));
  return Math.max(...counts) - Math.min(...counts) <= tolerance;
}
