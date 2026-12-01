const assert = require("node:assert/strict");
const fs = require("node:fs");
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

const living = require("./fm-living-interview-context.ts");

test("Step 1 & 2: Net scrape populates Column 2 findings and Column 3 discrepancies", () => {
  const findings = living.runNetScrapeForContext(
    "Marcus Vance",
    "Provo, UT",
    "Old booking mugshot and court docket missing reduction",
    ["Old arrest / booking mugshot on scraper site"],
  );
  assert.equal(findings.length, 3);
  assert.equal(findings[0].sourceType, "mugshot_site");
  assert.equal(findings[0].flaggedForTakedown, false);
  assert.equal(findings[0].statusFlag, "SYNTHETIC_DEMO_PREVIEW");
  assert.equal(findings[0].isSyntheticDemo, true);
  assert.doesNotMatch(findings[0].sourceTitle, /Marcus Vance/i);
  assert.match(findings[0].sourceTitle, /DEMO EXAMPLE ONLY — NO PUBLIC SEARCH RUN/);

  const discrepancies = living.computeColumnThreeDiscrepancies({
    subjectName: "Marcus Vance",
    contentToClearInput: "Old booking mugshot",
    selectedClearTags: [],
    officialRecordInput: "2021 Class A misdemeanor — completed probation early",
    scrapeFindings: findings,
    goals: ["Land $22/hr shop role", "Clear old mugshot link", "Save $2,000"],
  });
  assert.equal(discrepancies.length, 3);
  assert.match(discrepancies[0].title, /Discrepancy/i);
  assert.match(discrepancies[1].whatYouToldSparky, /Land \$22\/hr shop role/);
});

test("Step 3, 4, 5: Living interview state computes 3 goals, 3 frictions, letter, and no-card billing reminder", () => {
  const initial = living.createInitialLivingInterviewState();
  const updated = living.recomputeLivingInterviewState({
    ...initial,
    subjectName: "Marcus Vance",
    cityState: "Salt Lake City, UT",
    contentToClearInput: "Remove old mugshot index listing",
    officialRecordInput: "Completed all court requirements in 2023.",
    goals: [
      "Get hired in fleet maintenance at $24/hr",
      "Dispute outdated mugshot scraper listing",
      "Finish 1 FM module a month to keep 50% discount",
    ],
    frictions: [
      "Worried about employer Google search",
      "Resume is 4 years old with a gap",
      "Evening treatment group on Tuesdays",
    ],
    topSkillProof: "ASE brake & diesel diagnostics + 18 months clean compliance",
    deliveryEmail: "marcus@example.com",
    accountSignedUp: true,
  });

  assert.equal(updated.billingPromise.todayChargeUsd, 0);
  assert.equal(updated.billingPromise.cardGatheredToday, false);
  assert.match(updated.billingPromise.cardGatheredWhen, /only ask for a card on the day of billing renewal/i);
  assert.match(updated.generatedLetter, /Marcus Vance/);
  assert.match(updated.generatedLetter, /Get hired in fleet maintenance/);

  const sheet = living.formatContextSheetDownloadText(updated);
  assert.match(sheet, /YOUR 3 GOALS/);
  assert.match(sheet, /YOUR 3 FRICTION POINTS/);
  assert.match(sheet, /DEMO EXAMPLE ONLY — NO PUBLIC SEARCH RUN/);
  assert.match(sheet, /DIFFERENCES & DISCREPANCIES/);
  assert.match(sheet, /Credit Card Gathered Today: NO/);
});

test("Employment doorway: rebuildResumeFromOldOrGappedInput handles old or empty resumes gracefully", () => {
  const rebuilt = living.rebuildResumeFromOldOrGappedInput({
    rawResumeText: "2018-2020: Lube Tech at QuickLube (old resume with gap after 2020)",
    subjectName: "Marcus Vance",
    cityState: "Provo, UT",
    topSkillProof: "Shop diagnostics and inventory",
    goals: ["Full-time automotive tech", "Build savings", "Stay compliant"],
  });
  assert.match(rebuilt, /MARCUS VANCE/);
  assert.match(rebuilt, /GAPS FRAMED HONESTLY/);
  assert.match(rebuilt, /2018-2020: Lube Tech/);
});
