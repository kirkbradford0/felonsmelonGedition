const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const Module = require("node:module");
const ts = require("typescript");

Module._extensions[".ts"] = function transpileTypeScript(module, filename) {
  const source = fs.readFileSync(filename, "utf8");
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2023,
      esModuleInterop: true,
    },
    fileName: filename,
  });
  module._compile(transpiled.outputText, filename);
};

function loadTypeScriptModule(relativePath) {
  const filePath = path.join(__dirname, relativePath);
  const source = fs.readFileSync(filePath, "utf8");
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2023,
      esModuleInterop: true,
    },
    fileName: filePath,
  });
  const mod = new Module(filePath, module);
  mod.filename = filePath;
  mod.paths = Module._nodeModulePaths(path.dirname(filePath));
  mod._compile(transpiled.outputText, filePath);
  return mod.exports;
}

const a = loadTypeScriptModule("./fm-fetch.ts");
const {
  MIN_RATE_LIMIT_MS,
  ROBOTS_REVIEW_MAX_AGE_DAYS,
  NOT_FOUND,
  FetchRefused,
  createFetchWorld,
  registerSource,
  setKillSwitch,
  decideFetch,
  contentAddress,
  payloadPathFor,
  fetchSource,
  extractFields,
  needsReview,
  fetchLedger,
  fetchMetrics,
} = a;

const AT = "2026-10-03T12:00:00Z";
/** Derived from AT so the clock and the review date can never drift apart. */
const T = Date.parse(AT);
const REVIEWED = "2026-09-01"; // 32 days before T, well inside the 90-day limit

/** A fetcher that never touches a socket. */
function fakeFetcher(body = "<html>court record</html>", status = 200) {
  return async () => ({ status, body });
}

/** A fetcher that fails the test if it is ever called. */
function forbiddenFetcher() {
  return async () => {
    throw new Error("NETWORK WAS CALLED — this test must not make a request");
  };
}

const GOOD_SOURCE = {
  id: "src-ut-courts",
  name: "Utah District Court records",
  url: "https://www.utcourts.gov/case/1",
  sourceType: "public-record",
  robotsOk: true,
  tosReviewed: REVIEWED,
  bulkRestrict: null,
  fcrcScope: true,
  active: true,
};

function goodWorld(fetcher = fakeFetcher()) {
  return createFetchWorld({
    config: {
      userAgent: "FelonsMelonBot/1.0 (+https://felonsmelon.com/bot)",
      rateLimitMs: MIN_RATE_LIMIT_MS,
      respectRobots: true,
      networkEnabled: true,
    },
    fetcher,
  });
}

/* ------------------------------------------------------------------ *
 * Required configuration — no convenient defaults
 * ------------------------------------------------------------------ */

test("a userAgent is required", () => {
  assert.throws(
    () =>
      createFetchWorld({
        config: { userAgent: "", rateLimitMs: 1000, respectRobots: true, networkEnabled: true },
        fetcher: fakeFetcher(),
      }),
    /userAgent is required/
  );
});

test("rateLimitMs is required and has no default", () => {
  assert.throws(
    () =>
      createFetchWorld({
        config: { userAgent: "FelonsMelonBot/1.0 (+https://x.com)", respectRobots: true, networkEnabled: true },
        fetcher: fakeFetcher(),
      }),
    /rateLimitMs is required/
  );
});

test("a rate limit below the floor is refused", () => {
  assert.throws(
    () =>
      createFetchWorld({
        config: { userAgent: "FelonsMelonBot/1.0 (+https://x.com)", rateLimitMs: 50, respectRobots: true, networkEnabled: true },
        fetcher: fakeFetcher(),
      }),
    /below the floor/
  );
});

test("respectRobots must be the literal true, not merely truthy", () => {
  for (const value of [1, "yes", undefined]) {
    assert.throws(
      () =>
        createFetchWorld({
          config: { userAgent: "FelonsMelonBot/1.0 (+https://x.com)", rateLimitMs: 1000, respectRobots: value, networkEnabled: true },
          fetcher: fakeFetcher(),
        }),
      /literal true/,
      String(value)
    );
  }
});

/* ------------------------------------------------------------------ *
 * Network is OFF by default
 * ------------------------------------------------------------------ */

test("network access is off unless explicitly enabled", async () => {
  const w = createFetchWorld({
    config: {
      userAgent: "FelonsMelonBot/1.0 (+https://felonsmelon.com/bot)",
      rateLimitMs: MIN_RATE_LIMIT_MS,
      respectRobots: true,
      // networkEnabled omitted
    },
    fetcher: forbiddenFetcher(),
  });
  registerSource(w, GOOD_SOURCE, AT);

  await assert.rejects(() => fetchSource(w, "src-ut-courts", T), FetchRefused);
  const d = decideFetch(w, "src-ut-courts", T);
  assert.equal(d.allowed, false);
  assert.match(d.reason, /network access is not enabled/);
});

test("networkEnabled false behaves the same as omitted", async () => {
  const w = createFetchWorld({
    config: { userAgent: "FelonsMelonBot/1.0 (+https://x.com)", rateLimitMs: 1000, respectRobots: true, networkEnabled: false },
    fetcher: forbiddenFetcher(),
  });
  registerSource(w, GOOD_SOURCE, AT);
  await assert.rejects(() => fetchSource(w, "src-ut-courts", T), /network access is not enabled/);
});

/* ------------------------------------------------------------------ *
 * A8 — the kill switch
 * ------------------------------------------------------------------ */

test("the kill switch halts everything, before anything else is checked", async () => {
  const w = goodWorld(forbiddenFetcher());
  registerSource(w, GOOD_SOURCE, AT);
  setKillSwitch(w, true, AT);

  const d = decideFetch(w, "src-ut-courts", T);
  assert.equal(d.allowed, false);
  assert.match(d.reason, /kill switch/);
  await assert.rejects(() => fetchSource(w, "src-ut-courts", T), /kill switch/);
});

test("re-arming the kill switch restores fetching", () => {
  const w = goodWorld();
  registerSource(w, GOOD_SOURCE, AT);
  setKillSwitch(w, true, AT);
  assert.equal(decideFetch(w, "src-ut-courts", T).allowed, false);
  setKillSwitch(w, false, AT);
  assert.equal(decideFetch(w, "src-ut-courts", T).allowed, true);
});

/* ------------------------------------------------------------------ *
 * Source register — fail closed
 * ------------------------------------------------------------------ */

test("an unregistered source is refused", () => {
  const w = goodWorld(forbiddenFetcher());
  const d = decideFetch(w, "not-registered", T);
  assert.equal(d.allowed, false);
  assert.match(d.reason, /not in the source register/);
});

test("an inactive source is refused", () => {
  const w = goodWorld();
  registerSource(w, { ...GOOD_SOURCE, active: false }, AT);
  assert.match(decideFetch(w, "src-ut-courts", T).reason, /marked inactive/);
});

test("an unchecked robots status fails closed", () => {
  const w = goodWorld();
  registerSource(w, { ...GOOD_SOURCE, robotsOk: null }, AT);
  const d = decideFetch(w, "src-ut-courts", T);
  assert.equal(d.allowed, false);
  assert.match(d.reason, /Unknown is a refusal, not a maybe/);
});

test("robots.txt disallow is honoured", () => {
  const w = goodWorld();
  registerSource(w, { ...GOOD_SOURCE, robotsOk: false }, AT);
  assert.match(decideFetch(w, "src-ut-courts", T).reason, /robots.txt disallows/);
});

test("an unreviewed terms of service is refused", () => {
  const w = goodWorld();
  registerSource(w, { ...GOOD_SOURCE, tosReviewed: null }, AT);
  assert.match(decideFetch(w, "src-ut-courts", T).reason, /never been reviewed by a human/);
});

test("a stale terms review is refused", () => {
  const w = goodWorld();
  registerSource(w, { ...GOOD_SOURCE, tosReviewed: "2020-01-01" }, AT);
  const d = decideFetch(w, "src-ut-courts", T);
  assert.equal(d.allowed, false);
  assert.match(d.reason, /past the 90-day limit/);
});

test("a source registration is validated", () => {
  const w = goodWorld();
  assert.throws(() => registerSource(w, { ...GOOD_SOURCE, id: "" }, AT), /needs an id, a name, and a url/);
  assert.throws(() => registerSource(w, { ...GOOD_SOURCE, url: "" }, AT), /needs an id, a name, and a url/);
});

test("a user-supplied source cannot be marked as consumer-reporting", () => {
  const w = goodWorld();
  assert.throws(
    () => registerSource(w, { ...GOOD_SOURCE, sourceType: "user-supplied", fcrcScope: true }, AT),
    /not a consumer-reporting source/
  );
});

/* ------------------------------------------------------------------ *
 * Rate limiting
 * ------------------------------------------------------------------ */

test("a second request inside the rate limit is refused", async () => {
  const w = goodWorld();
  registerSource(w, GOOD_SOURCE, AT);
  await fetchSource(w, "src-ut-courts", T);

  const d = decideFetch(w, "src-ut-courts", T + 10);
  assert.equal(d.allowed, false);
  assert.match(d.reason, /only 10ms since the last request/);
});

test("a request after the rate limit passes", async () => {
  const w = goodWorld();
  registerSource(w, GOOD_SOURCE, AT);
  await fetchSource(w, "src-ut-courts", T);
  assert.equal(decideFetch(w, "src-ut-courts", T + MIN_RATE_LIMIT_MS).allowed, true);
});

/* ------------------------------------------------------------------ *
 * A3 / A4 — fetch, hash, store
 * ------------------------------------------------------------------ */

test("a fetch records a hash, a size, and a content-addressed path", async () => {
  const w = goodWorld();
  registerSource(w, GOOD_SOURCE, AT);
  const raw = await fetchSource(w, "src-ut-courts", T);

  assert.match(raw.sha256, /^[0-9a-f]{64}$/);
  assert.equal(raw.httpStatus, 200);
  assert.ok(raw.bytes > 0);
  assert.match(raw.payloadPath, /^BELL_BURNELL\/raw\/src-ut-courts\/[0-9a-f]{64}\.html$/);
});

test("the hash is the real sha256 of the bytes", () => {
  // sha256("hello") is well known
  assert.equal(
    contentAddress("hello"),
    "2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824"
  );
});

test("identical bytes are stored once, not twice", async () => {
  const w = goodWorld(fakeFetcher("the same page"));
  registerSource(w, GOOD_SOURCE, AT);
  await fetchSource(w, "src-ut-courts", T);
  await fetchSource(w, "src-ut-courts", T + MIN_RATE_LIMIT_MS);
  assert.equal(w.fetches.size, 1, "content-addressed store holds one copy");
  assert.equal(w.payloadBodies.size, 1);
});

test("the fetch ledger records refusals as well as successes", async () => {
  const w = goodWorld();
  registerSource(w, { ...GOOD_SOURCE, robotsOk: false }, AT);
  await assert.rejects(() => fetchSource(w, "src-ut-courts", T));

  const kinds = fetchLedger(w).map((e) => e.kind);
  assert.ok(kinds.includes("registered"));
  assert.ok(kinds.includes("refused"));
  assert.equal(kinds.includes("fetched"), false);
});

test("the ledger records a successful fetch", async () => {
  const w = goodWorld();
  registerSource(w, GOOD_SOURCE, AT);
  await fetchSource(w, "src-ut-courts", T);
  const fetched = fetchLedger(w).filter((e) => e.kind === "fetched");
  assert.equal(fetched.length, 1);
  assert.match(fetched[0].detail, /src-ut-courts/);
});

test("metrics count sources, unique payloads and refusals", async () => {
  const w = goodWorld();
  registerSource(w, GOOD_SOURCE, AT);
  registerSource(w, { ...GOOD_SOURCE, id: "src-b", robotsOk: false }, AT);
  await fetchSource(w, "src-ut-courts", T);
  await assert.rejects(() => fetchSource(w, "src-b", T + MIN_RATE_LIMIT_MS));

  const m = fetchMetrics(w);
  assert.equal(m.sources, 2);
  assert.equal(m.uniquePayloads, 1);
  assert.equal(m.refusals, 1);
});

test("payloadPathFor is a pure function of its inputs", () => {
  assert.equal(
    payloadPathFor("abc123", "src-x"),
    payloadPathFor("abc123", "src-x")
  );
});

/* ------------------------------------------------------------------ *
 * A6 — extraction never invents
 * ------------------------------------------------------------------ */

test("a field the extractor cannot find becomes a review marker", async () => {
  const w = goodWorld(fakeFetcher("<html>no disposition here</html>"));
  registerSource(w, GOOD_SOURCE, AT);
  const raw = await fetchSource(w, "src-ut-courts", T);

  const fields = extractFields(w, raw.sha256, {
    disposition: (body) => {
      const m = body.match(/Disposition:\s*([^<]+)/i);
      return m ? m[1] : null;
    },
    caseNumber: (body) => {
      const m = body.match(/Case No\.?\s*([0-9-]+)/i);
      return m ? m[1] : null;
    },
  });

  assert.equal(fields.disposition, NOT_FOUND);
  assert.equal(fields.caseNumber, NOT_FOUND);
  assert.equal(needsReview(fields), true);
});

test("a field the extractor finds is returned, and no marker appears", async () => {
  const w = goodWorld(fakeFetcher("<html>Disposition: Dismissed</html>"));
  registerSource(w, GOOD_SOURCE, AT);
  const raw = await fetchSource(w, "src-ut-courts", T);

  const fields = extractFields(w, raw.sha256, {
    disposition: (body) => {
      const m = body.match(/Disposition:\s*([^<]+)/i);
      return m ? m[1] : null;
    },
  });

  assert.equal(fields.disposition, "Dismissed");
  assert.equal(needsReview(fields), false);
});

test("an empty extraction is a marker, not an empty string", async () => {
  const w = goodWorld(fakeFetcher("<html>x</html>"));
  registerSource(w, GOOD_SOURCE, AT);
  const raw = await fetchSource(w, "src-ut-courts", T);
  const fields = extractFields(w, raw.sha256, { thing: () => "   " });
  assert.equal(fields.thing, NOT_FOUND);
});

test("extraction refuses a payload that was never fetched", () => {
  const w = goodWorld();
  assert.throws(
    () => extractFields(w, "deadbeef", { x: () => "y" }),
    /Nothing is extracted that was not first fetched and hashed/
  );
});

/* ------------------------------------------------------------------ *
 * STRUCTURAL — no address-harvesting capability exists in this module
 * ------------------------------------------------------------------ */

test("fm-fetch.ts contains no contact-harvesting capability", () => {
  const src = fs.readFileSync(path.join(__dirname, "fm-fetch.ts"), "utf8");
  const code = src
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\/\/.*$/gm, "");

  for (const forbidden of [
    "mailto",
    "\\b[\\w.]+@[\\w.]+\\b", // an email-shaped regex
    "emailAddress",
    "phoneNumber",
    "harvest",
  ]) {
    assert.equal(
      new RegExp(forbidden).test(code),
      false,
      `fm-fetch.ts must contain no '${forbidden}' — address harvesting is an ` +
        `aggravated violation under 15 U.S.C. 7704(b)(1)(A)(i)`
    );
  }
});

/* ------------------------------------------------------------------ *
 * Determinism
 * ------------------------------------------------------------------ */

test("the same fetch at the same time produces the same record", async () => {
  const run = async () => {
    const w = goodWorld(fakeFetcher("<html>stable</html>"));
    registerSource(w, GOOD_SOURCE, AT);
    const raw = await fetchSource(w, "src-ut-courts", T);
    return JSON.stringify(raw);
  };
  assert.equal(await run(), await run());
});

/* ------------------------------------------------------------------ *
 * The full gate sequence, in order
 * ------------------------------------------------------------------ */

test("every refusal reason is reported, in precedence order", async () => {
  // kill switch beats network flag
  const w1 = createFetchWorld({
    config: { userAgent: "FelonsMelonBot/1.0 (+https://x.com)", rateLimitMs: 1000, respectRobots: true, networkEnabled: false },
    fetcher: forbiddenFetcher(),
  });
  setKillSwitch(w1, true, AT);
  assert.match(decideFetch(w1, "anything", T).reason, /kill switch/);

  // network flag beats registration
  assert.match(decideFetch(w1, "anything", T).reason, /kill switch/);

  // then registration, then robots, then tos, then rate limit
  const w2 = goodWorld();
  assert.match(decideFetch(w2, "x", T).reason, /source register/);
  registerSource(w2, { ...GOOD_SOURCE, robotsOk: null }, AT);
  assert.match(decideFetch(w2, "src-ut-courts", T).reason, /never been checked/);
  registerSource(w2, { ...GOOD_SOURCE, tosReviewed: null }, AT);
  assert.match(decideFetch(w2, "src-ut-courts", T).reason, /reviewed by a human/);
  registerSource(w2, GOOD_SOURCE, AT);
  assert.equal(decideFetch(w2, "src-ut-courts", T).allowed, true);
});
