const assert = require("node:assert/strict");
const test = require("node:test");
const { loadTypeScriptModule } = require("../test-utils/load-typescript-module");

const {
  FREE_KITS,
  PRIMARY_LP_KITS,
  ALL_FREE_KITS,
  evaluateFreeKitIntakeHandoff,
} = loadTypeScriptModule("./free-kits.ts", __dirname);

test("LP#1 - LP#3 map to required routes and FK1, FK2, FK4 codes", () => {
  assert.equal(FREE_KITS["resource-kit"].route, "/lp/resource-kit");
  assert.equal(FREE_KITS["resource-kit"].code, "FK1");
  assert.equal(FREE_KITS["resource-kit"].lpNumber, "LP#1");

  assert.equal(FREE_KITS["citation-hack"].route, "/lp/citation-hack");
  assert.equal(FREE_KITS["citation-hack"].code, "FK2");
  assert.equal(FREE_KITS["citation-hack"].lpNumber, "LP#2");

  assert.equal(FREE_KITS["neuro-reentry"].route, "/lp/neuro-reentry");
  assert.equal(FREE_KITS["neuro-reentry"].code, "FK4");
  assert.equal(FREE_KITS["neuro-reentry"].lpNumber, "LP#3");
});

test("all free kits (FK1 - FK4) feed directly into /start intake flow", () => {
  assert.equal(PRIMARY_LP_KITS.length, 3);
  assert.equal(ALL_FREE_KITS.length, 4);

  for (const kit of ALL_FREE_KITS) {
    assert.match(kit.startHref, /^\/start\?kit=fk[1-4]/);
    assert.ok(kit.whatsInside.length >= 3);
    assert.equal(kit.actionSteps.length, 3);
  }
});

test("evaluateFreeKitIntakeHandoff enforces INV-WARRANT-SAFE-FLUSH on post-citation/open-case notes and creates zero-fact placeholder", () => {
  const cleanHandoff = evaluateFreeKitIntakeHandoff({
    kitSlug: "resource-kit",
    customGrainNote: "Ready for warehouse shift work with reliable morning transit.",
  });

  assert.equal(cleanHandoff.flushedFromStorage, false);
  assert.equal(
    cleanHandoff.persistedCustomGrainNote,
    "Ready for warehouse shift work with reliable morning transit.",
  );
  assert.equal(cleanHandoff.pendingChargePlaceholder, null);

  const openCaseHandoff = evaluateFreeKitIntakeHandoff({
    kitSlug: "citation-hack",
    customGrainNote:
      "I just got a DUI and have pending charges with detectives asking questions.",
  });

  assert.equal(openCaseHandoff.flushedFromStorage, true);
  assert.equal(openCaseHandoff.requiresImmediateAttorney, true);
  assert.equal(openCaseHandoff.persistedCustomGrainNote, null);
  assert.equal(openCaseHandoff.storagePayload.customGrainNote, null);
  assert.ok(openCaseHandoff.pendingChargePlaceholder);
  assert.equal(openCaseHandoff.pendingChargePlaceholder.storedFactsCount, 0);
  assert.match(openCaseHandoff.attorneyDirective, /seek the advice of an attorney/i);
});
