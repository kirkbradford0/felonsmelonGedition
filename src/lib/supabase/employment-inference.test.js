const assert = require("node:assert/strict");
const test = require("node:test");
const { loadTypeScriptModule } = require("../test-utils/load-typescript-module");

test("employment inference client enforces strict isolation from main recovery DB", () => {
  const prevMainUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const prevMainAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const prevEmpUrl = process.env.NEXT_PUBLIC_EMPLOYMENT_SUPABASE_URL;
  const prevEmpAnon = process.env.NEXT_PUBLIC_EMPLOYMENT_SUPABASE_ANON_KEY;

  try {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://main-recovery.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon_main";
    process.env.NEXT_PUBLIC_EMPLOYMENT_SUPABASE_URL = "https://main-recovery.supabase.co";
    process.env.NEXT_PUBLIC_EMPLOYMENT_SUPABASE_ANON_KEY = "anon_emp";

    const mod = loadTypeScriptModule("./employment-inference.ts", __dirname);
    const sameUrlCheck = mod.assertEmploymentIsolation();
    assert.equal(sameUrlCheck.isolated, false);
    assert.match(sameUrlCheck.reason, /Strict isolation violation/i);

    process.env.NEXT_PUBLIC_EMPLOYMENT_SUPABASE_URL = "https://employment-isolated.supabase.co";
    const isolatedCheck = mod.assertEmploymentIsolation();
    assert.equal(isolatedCheck.isolated, true);
    assert.equal(isolatedCheck.reason, null);
  } finally {
    if (prevMainUrl === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    else process.env.NEXT_PUBLIC_SUPABASE_URL = prevMainUrl;
    if (prevMainAnon === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    else process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = prevMainAnon;
    if (prevEmpUrl === undefined) delete process.env.NEXT_PUBLIC_EMPLOYMENT_SUPABASE_URL;
    else process.env.NEXT_PUBLIC_EMPLOYMENT_SUPABASE_URL = prevEmpUrl;
    if (prevEmpAnon === undefined) delete process.env.NEXT_PUBLIC_EMPLOYMENT_SUPABASE_ANON_KEY;
    else process.env.NEXT_PUBLIC_EMPLOYMENT_SUPABASE_ANON_KEY = prevEmpAnon;
  }
});
