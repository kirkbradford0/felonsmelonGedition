#!/usr/bin/env node
// SPINGO campaign dry-run.
//
// Plans a campaign run from a JSON file, prints exactly what would happen, and
// stops. There is no send path in this script at all: the provider is never
// constructed, so no network call can occur even if the config is wrong.
//
// Usage:
//   node scripts/spingo-campaign-dry-run.js [config.json]
//
// Default config: scripts/spingo-campaign-dry-run-sample.json
// (all addresses in the sample are example.com placeholders).

const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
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

const { planCampaignRun } = require(path.join(
  __dirname,
  "..",
  "src",
  "lib",
  "marketing",
  "campaign-core.ts",
));
const { auditAllTemplates } = require(path.join(
  __dirname,
  "..",
  "src",
  "lib",
  "marketing",
  "email-templates.ts",
));

function hashEmail(email) {
  return crypto.createHash("sha256").update(email.trim().toLowerCase()).digest("hex");
}

function readJson(filePath) {
  const raw = fs.readFileSync(filePath, "utf8");
  return JSON.parse(raw);
}

function main() {
  const configPath =
    process.argv[2] ||
    path.join(__dirname, "spingo-campaign-dry-run-sample.json");

  if (!fs.existsSync(configPath)) {
    console.error(`Config not found: ${configPath}`);
    process.exit(2);
  }

  const input = readJson(configPath);
  const campaign = input.campaign || {};
  const recipientRows = Array.isArray(input.recipients) ? input.recipients : [];
  const suppressions = Array.isArray(input.suppressions)
    ? input.suppressions.map(hashEmail)
    : [];

  const recipients = recipientRows.map((row) => ({
    recipientRef: String(row.recipientRef || "unknown"),
    emailHash: hashEmail(String(row.email || "")),
    consentBasis: row.consentBasis || "opt_in",
    firstName: row.firstName || "there",
    suppressed: row.suppressed === true,
    source: row.source,
  }));

  // Nothing is sent; the mock provider is only used to prove rendering works.
  const plan = planCampaignRun({
    config: {
      campaignId: campaign.campaignId || "spingo-launch",
      version: Number(campaign.version || 1),
      templateId: campaign.templateId || "campaign-initial",
      senderName: campaign.senderName || "",
      postalAddress: campaign.postalAddress || "",
      siteBaseUrl: campaign.siteBaseUrl || "https://www.felonsmelon.com",
      approvedBy: campaign.approvedBy ?? null,
      approvedAt: campaign.approvedAt ?? null,
      batchSize: Number(campaign.batchSize || 12),
      dailyCap: Number(campaign.dailyCap || 12),
    },
    recipients,
    suppressions,
  });

  console.log("SPINGO campaign DRY RUN — nothing is sent.\n");
  console.log(`Config: ${configPath}`);
  console.log(`Campaign: ${campaign.campaignId || "spingo-launch"} v${campaign.version || 1}`);
  console.log(`Template: ${campaign.templateId || "campaign-initial"}`);
  console.log(`Recipients: ${recipientRows.length}`);
  console.log("");

  const templateIssues = auditAllTemplates();
  if (templateIssues.length) {
    console.log("Template compliance issues:");
    for (const issue of templateIssues) {
      console.log(`  - ${issue.templateId}: ${issue.rule} (${issue.detail})`);
    }
    console.log("");
  } else {
    console.log("Template compliance: clean (no banned campaign language).\n");
  }

  if (!plan.ok) {
    console.log(`REFUSED: ${plan.error}`);
    process.exitCode = 1;
    return;
  }

  const skippedByReason = plan.skipped.reduce((acc, item) => {
    acc[item.reason] = (acc[item.reason] || 0) + 1;
    return acc;
  }, {});

  console.log(`Batch cap for this run: ${plan.batchCap}`);
  console.log(`Would send: ${plan.sends.length}`);
  console.log(`Would skip: ${plan.skipped.length}`);
  for (const [reason, count] of Object.entries(skippedByReason)) {
    console.log(`  - ${reason}: ${count}`);
  }

  if (plan.sends.length) {
    console.log("\nWould send to (opaque refs only):");
    for (const send of plan.sends) {
      console.log(
        `  - ${send.recipientRef}  (${send.consentBasis}, key ${send.idempotencyKey.slice(0, 12)}…)`,
      );
    }
  }

  console.log("\nStop. Live sending requires Hermes provider configuration and Kirk's approval.");
}

main();
