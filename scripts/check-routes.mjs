import { readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const appDir = path.join(__dirname, "..", "src", "app");
const baseUrl = process.env.ROUTE_CHECK_BASE_URL ?? "https://www.felonsmelon.com";

const dynamicSamples = {
  "[token]": "test-token-00000000",
  "[moduleNumber]": "1",
  "[code]": "TESTCODE",
  "[coachId]": "sparky",
  "[goalId]": "goal-1",
  "[sessionId]": "session-1",
  "[tool]": "proof",
};

function walkPages(dir, segments = []) {
  const routes = [];
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    const stat = statSync(full);
    if (stat.isDirectory()) {
      const next = entry.startsWith("(") && entry.endsWith(")")
        ? segments
        : [...segments, entry];
      routes.push(...walkPages(full, next));
      continue;
    }
    if (entry === "page.tsx" || entry === "page.ts") {
      const route =
        "/" +
        segments
          .map((part) => dynamicSamples[part] ?? part)
          .filter(Boolean)
          .join("/");
      routes.push(route === "/" ? "/" : route.replace(/\/+/g, "/"));
    }
  }
  return routes;
}

function walkApis(dir, segments = []) {
  const routes = [];
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    const stat = statSync(full);
    if (stat.isDirectory()) {
      routes.push(...walkApis(full, [...segments, entry]));
      continue;
    }
    if (entry === "route.ts" || entry === "route.js") {
      const route =
        "/api/" +
        segments
          .map((part) => dynamicSamples[part] ?? part)
          .join("/");
      routes.push(route);
    }
  }
  return routes;
}

async function probe(url, method = "GET") {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(url, {
      method,
      redirect: "manual",
      signal: controller.signal,
      headers: method === "POST" ? { "Content-Type": "application/json" } : undefined,
      body:
        method === "POST"
          ? JSON.stringify(method === "POST" ? {} : undefined)
          : undefined,
    });
    clearTimeout(timeout);
    return {
      status: response.status,
      location: response.headers.get("location"),
    };
  } catch (issue) {
    clearTimeout(timeout);
    return {
      status: 0,
      error: issue instanceof Error ? issue.message : String(issue),
    };
  }
}

function classify(pathname, status, method) {
  if (status === 0) return "error";
  if (status >= 500) return "error";
  if (status === 404) return "missing";
  if (status === 405 && method === "GET") {
    return "api-post-only";
  }
  if ([200, 201, 204].includes(status)) return "ok";
  if ([301, 302, 307, 308].includes(status)) return "redirect";
  if ([401, 403, 405, 503].includes(status)) return "expected-guard";
  if (status === 400) return "expected-guard";
  return "warn";
}

const pages = [...new Set(walkPages(appDir))].sort();
const apis = [...new Set(walkApis(path.join(appDir, "api")))].sort();

const pageResults = [];
for (const route of pages) {
  const url = `${baseUrl}${route}`;
  const result = await probe(url, "GET");
  pageResults.push({
    route,
    ...result,
    bucket: classify(route, result.status, "GET"),
  });
}

const apiResults = [];
for (const route of apis) {
  const url = `${baseUrl}${route}`;
  const getResult = await probe(url, "GET");
  let bucket = classify(route, getResult.status, "GET");
  let status = getResult.status;
  let method = "GET";

  if (bucket === "api-post-only" || getResult.status === 405) {
    const postResult = await probe(url, "POST");
    status = postResult.status;
    method = "POST";
    bucket = classify(route, postResult.status, "POST");
    apiResults.push({ route, status, method, bucket, location: postResult.location, error: postResult.error });
  } else {
    apiResults.push({ route, status, method, bucket, location: getResult.location, error: getResult.error });
  }
}

const all = [...pageResults, ...apiResults];
const summary = {
  baseUrl,
  total: all.length,
  pages: pageResults.length,
  apis: apiResults.length,
  ok: all.filter((r) => r.bucket === "ok").length,
  redirect: all.filter((r) => r.bucket === "redirect").length,
  expectedGuard: all.filter((r) => r.bucket === "expected-guard").length,
  warn: all.filter((r) => r.bucket === "warn").length,
  missing: all.filter((r) => r.bucket === "missing").length,
  error: all.filter((r) => r.bucket === "error").length,
};

const problems = all.filter((r) => ["missing", "error", "warn"].includes(r.bucket));

console.log(JSON.stringify({ summary, problems, pages: pageResults, apis: apiResults }, null, 2));

process.exit(problems.length > 0 ? 1 : 0);