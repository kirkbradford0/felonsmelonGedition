import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(__dirname, "..", "public", "mockups");
const outFile = path.join(outDir, "fm-desktop-dashboard-mockup.png");

await mkdir(outDir, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: 1440, height: 1100 },
  deviceScaleFactor: 2,
});

const htmlPath = path.join(__dirname, "..", "public", "mockups", "fm-desktop-dashboard.html");
await page.goto(`file:///${htmlPath.replace(/\\/g, "/")}`, {
  waitUntil: "load",
  timeout: 30000,
});

await page.waitForTimeout(1500);

await page.screenshot({
  path: outFile,
  fullPage: true,
});

await browser.close();
console.log(`Saved mockup to ${outFile}`);