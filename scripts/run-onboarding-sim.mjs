import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const { loadTypeScriptModule } = require("../src/lib/test-utils/load-typescript-module.js");

const { runAllOnboardingSimulations } = loadTypeScriptModule(
  "./onboarding-sim.ts",
  path.join(__dirname, "..", "src", "lib", "fm-v2"),
);

const results = runAllOnboardingSimulations();

for (const result of results) {
  console.log(`\n=== ${result.label} ===`);
  console.log("Goals:", result.goals.join(" | "));
  console.log("Obstacles:", result.obstacles.join(" | "));
  console.log("Lane:", result.plan.lane, "| Urgency:", result.plan.urgency);
  console.log("Today:", result.plan.marching_orders_today);
  for (const day of result.plan.days) {
    console.log(day);
  }
}