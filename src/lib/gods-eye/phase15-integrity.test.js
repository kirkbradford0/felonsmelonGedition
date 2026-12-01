const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const Module = require("node:module");
const ts = require("typescript");

const repoRoot = path.resolve(__dirname, "../../..");

if (!Module._extensions[".ts"]) {
  Module._extensions[".ts"] = function transpileTypeScript(mod, filename) {
    const source = fs.readFileSync(filename, "utf8");
    const transpiled = ts.transpileModule(source, {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2023,
        esModuleInterop: true,
      },
      fileName: filename,
    });
    mod._compile(transpiled.outputText, filename);
  };
}

function loadTs(relPathFromRepoRoot) {
  const filePath = path.join(repoRoot, relPathFromRepoRoot);
  return require(filePath);
}

test("Phase 1.5 (1): runNetScrapeForContext outputs explicit SYNTHETIC_DEMO_PREVIEW with no name interpolation", () => {
  const living = loadTs("src/lib/fm-living-interview-context.ts");
  const findings = living.runNetScrapeForContext(
    "Jane Doe",
    "Ogden, UT",
    "Old booking photo",
    [],
  );
  assert.equal(findings.length, 3);
  for (const finding of findings) {
    assert.equal(finding.statusFlag, "SYNTHETIC_DEMO_PREVIEW");
    assert.equal(finding.isSyntheticDemo, true);
    assert.equal(finding.flaggedForTakedown, false);
    assert.match(finding.sourceTitle, /DEMO EXAMPLE ONLY — NO PUBLIC SEARCH RUN/);
    assert.doesNotMatch(finding.sourceTitle, /Jane Doe/);
    assert.doesNotMatch(finding.snippet, /Jane Doe/);
  }
});

test("Phase 1.5 (2): /kit/bundle gate verifies Stripe checkout & /kit copy is honest", async () => {
  const { verifyKitAccess } = loadTs("src/app/api/kit/verify/route.ts");

  const deniedProd = await verifyKitAccess({
    sessionId: "",
    mode: "direct_preview",
    secretKey: "",
    nodeEnv: "production",
  });
  assert.equal(deniedProd.status, 402);
  assert.equal(deniedProd.body.verified, false);

  const previewDev = await verifyKitAccess({
    sessionId: "",
    mode: "direct_preview",
    secretKey: "",
    nodeEnv: "development",
  });
  assert.equal(previewDev.status, 200);
  assert.equal(previewDev.body.verified, true);
  assert.equal(previewDev.body.mode, "dev_preview");

  const unpaidStripe = await verifyKitAccess({
    sessionId: "cs_test_unpaid",
    secretKey: "sk_test_dummy",
    nodeEnv: "production",
    retrieveSession: async () => ({
      payment_status: "unpaid",
      metadata: { kind: "narrative_kit_direct" },
    }),
  });
  assert.equal(unpaidStripe.status, 402);
  assert.equal(unpaidStripe.body.verified, false);

  const paidStripe = await verifyKitAccess({
    sessionId: "cs_test_paid",
    secretKey: "sk_test_dummy",
    nodeEnv: "production",
    retrieveSession: async () => ({
      payment_status: "paid",
      metadata: { kind: "narrative_kit_direct" },
    }),
  });
  assert.equal(paidStripe.status, 200);
  assert.equal(paidStripe.body.verified, true);
  assert.equal(paidStripe.body.mode, "stripe_paid");

  const checkoutSource = fs.readFileSync(
    path.join(repoRoot, "src/app/api/kit/checkout/route.ts"),
    "utf8",
  );
  assert.doesNotMatch(checkoutSource, /direct_preview_fallback/);

  const kitPageSource = fs.readFileSync(path.join(repoRoot, "src/app/kit/page.tsx"), "utf8");
  assert.doesNotMatch(kitPageSource, /inference engine trained/i);
  assert.doesNotMatch(kitPageSource, /Trained on real hiring manager psychology/i);
  assert.match(kitPageSource, /deterministic structured document builder/i);
});

test("Phase 1.5 (3): /inference-test and /api/inference enforce protection & fail closed", async () => {
  const middlewareSource = fs.readFileSync(path.join(repoRoot, "middleware.ts"), "utf8");
  const proxySource = fs.readFileSync(path.join(repoRoot, "src/proxy.ts"), "utf8");
  const apiRouteSource = fs.readFileSync(
    path.join(repoRoot, "src/app/api/inference/route.ts"),
    "utf8",
  );

  assert.match(proxySource, /DEVELOPER_ONLY_PREFIXES[\s\S]*"\/inference-test"/);
  assert.match(middlewareSource, /PROTECTED_PREFIXES[\s\S]*"\/inference-test"/);
  assert.match(apiRouteSource, /getAuthenticatedApiContext/);
});

test("Phase 1.5 (4): DEFAULT_USER_SESSION_CONTEXT fails closed", () => {
  const masterFlow = loadTs("src/lib/fm-master-flow.ts");
  assert.equal(masterFlow.DEFAULT_USER_SESSION_CONTEXT.riskScore, 0);
  assert.equal(masterFlow.DEFAULT_USER_SESSION_CONTEXT.cleanCheckinStreak, 0);
  assert.equal(masterFlow.DEFAULT_USER_SESSION_CONTEXT.fmScore, 0);
  assert.equal(masterFlow.DEFAULT_USER_SESSION_CONTEXT.onboardingComplete, false);
  assert.equal(masterFlow.DEFAULT_USER_SESSION_CONTEXT.consentGranted, false);
});

test("Phase 1.5 (5): generateEventHash computes real SHA-256 hex digest (RFC 6234)", () => {
  const { generateEventHash } = loadTs("src/lib/fmkb-verification.ts");
  assert.equal(
    generateEventHash("abc"),
    "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
  );
  assert.equal(generateEventHash("abc").length, 64);
});

test("Phase 1.5 (6): Threat Dial copy is reframed to self-reported support & grounding need", () => {
  const catalogSource = fs.readFileSync(
    path.join(repoRoot, "src/lib/recovery-vault/catalog.ts"),
    "utf8",
  );
  const deckSource = fs.readFileSync(
    path.join(repoRoot, "src/components/modules/fm-work/FMWorkLifeSkillsDeck.tsx"),
    "utf8",
  );
  const jlpSource = fs.readFileSync(
    path.join(repoRoot, "src/components/reentry/JustLeftPrisonModule.tsx"),
    "utf8",
  );

  assert.doesNotMatch(catalogSource, /What was the real risk level/);
  assert.match(catalogSource, /self-reported 0-10 support scale/i);
  assert.match(deckSource, /Self-Reported Support Need/i);
  assert.match(deckSource, /never a criminal-risk or relapse prediction/i);
  assert.match(jlpSource, /never a risk score/i);
});
