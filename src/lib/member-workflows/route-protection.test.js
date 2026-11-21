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

const consent = require("../fm-consent.ts");

test("visitor access: /record-context and subpages are no longer gated", () => {
  assert.equal(consent.isConsentProtectedPath("/record-context"), false);
  assert.equal(consent.isConsentProtectedPath("/record-context/anything"), false);
});

test("visitor access: /interview subpages were never gated and stay open", () => {
  assert.equal(consent.isConsentProtectedPath("/interview"), false);
  assert.equal(consent.isConsentProtectedPath("/interview/deep/dive"), false);
});

test("private-route protection: account and private areas stay gated", () => {
  for (const pathname of [
    "/dashboard",
    "/settings",
    "/settings/consent",
    "/my-profile",
    "/profile",
    "/app/dashboard",
    "/onboarding/start",
    "/narrative",
    "/employment/interest",
    "/choose-your-lane",
  ]) {
    assert.equal(
      consent.isConsentProtectedPath(pathname),
      true,
      `${pathname} must stay consent-protected`,
    );
  }
});

test("public entry paths stay public", () => {
  for (const pathname of ["/", "/signup", "/login", "/support-packet", "/consent"]) {
    assert.equal(consent.isConsentProtectedPath(pathname), false, pathname);
  }
});

test("proxy.ts itself no longer lists /record-context", () => {
  const proxySource = fs.readFileSync(
    path.join(__dirname, "..", "..", "proxy.ts"),
    "utf8",
  );
  assert.equal(proxySource.includes('"/record-context"'), false);
  // Private prefixes must remain present in each list (they have slightly
  // different baselines: proxy never listed /narrative, fm-consent does).
  for (const kept of ['"/dashboard"', '"/settings"', '"/my-profile"']) {
    assert.equal(proxySource.includes(kept), true, `proxy must keep ${kept}`);
  }
  const consentSource = fs.readFileSync(
    path.join(__dirname, "..", "fm-consent.ts"),
    "utf8",
  );
  assert.equal(consentSource.includes('"/record-context"'), false);
  for (const kept of ['"/dashboard"', '"/settings"', '"/narrative"']) {
    assert.equal(
      consentSource.includes(kept),
      true,
      `fm-consent must keep ${kept}`,
    );
  }
});

test("API routes keep their own auth: matcher excludes /api from proxy, routes guard in-route", () => {
  const proxySource = fs.readFileSync(
    path.join(__dirname, "..", "..", "proxy.ts"),
    "utf8",
  );
  assert.match(proxySource, /\(\(\?!api\|/);

  const apiAuth = require("../api-auth.ts");
  const bearer = apiAuth.getBearerToken(new Request("http://localhost/api/x"));
  assert.equal(bearer, null, "missing Authorization header yields no token");

  const narrativesRoute = fs.readFileSync(
    path.join(__dirname, "..", "..", "app", "api", "narratives", "route.ts"),
    "utf8",
  );
  assert.match(narrativesRoute, /getAuthenticatedApiContext/);
  assert.match(narrativesRoute, /isMemberWritesEnabled/);

  const profileRoute = fs.readFileSync(
    path.join(__dirname, "..", "..", "app", "api", "member", "profile", "route.ts"),
    "utf8",
  );
  assert.match(profileRoute, /getAuthenticatedApiContext/);
  assert.match(profileRoute, /isMemberWritesEnabled/);

  const narrativeIdRoute = fs.readFileSync(
    path.join(__dirname, "..", "..", "app", "api", "narratives", "[id]", "route.ts"),
    "utf8",
  );
  assert.match(narrativeIdRoute, /getAuthenticatedApiContext/);
});

test("unauthenticated API context fails closed without touching the network", async () => {
  const apiAuth = require("../api-auth.ts");
  const result = await apiAuth.getAuthenticatedApiContext(
    new Request("http://localhost/api/narratives"),
  );
  assert.deepEqual(result, { error: "missing_token" });

  const message = apiAuth.getApiAuthErrorMessage("missing_token");
  assert.equal(message.status, 401);
});

test("write gate stays fail-closed on the narratives POST", async () => {
  // The transfer depends on POST /api/narratives; while writes are gated the
  // route must answer 503 before any insert happens.
  const gate = require("./gate.ts");
  assert.equal(gate.isMemberWritesEnabled(process.env), false);
  assert.match(gate.MEMBER_WRITES_GATED_MESSAGE, /Kirk authorizes/i);
});