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

const templates = require("./email-templates.ts");

const FULL_FIELDS = {
  firstName: "Marcus",
  link: "https://www.felonsmelon.com/signup?src=email",
  unsubscribeUrl: "https://www.felonsmelon.com/unsub?ref=abc",
  preferencesUrl: "https://www.felonsmelon.com/settings/preferences",
  postalAddress: "Felons Melon, PO Box 123, Salt Lake City, UT",
  senderName: "The Felons Melon team",
};

test("all templates render with no unresolved merge placeholders", () => {
  const ids = Object.keys(templates.EMAIL_TEMPLATES);

  for (const id of ids) {
    const rendered = templates.renderTemplate(id, FULL_FIELDS);
    assert.equal(rendered.subject.length > 0, true, `${id} subject`);
    assert.equal(rendered.text.length > 0, true, `${id} text`);
    assert.equal(
      /\{\{[a-z_]+\}\}/.test(rendered.text),
      false,
      `${id} text has unresolved merge field`,
    );

    if (rendered.html) {
      assert.equal(
        /\{\{[a-z_]+\}\}/.test(rendered.html),
        false,
        `${id} html has unresolved merge field`,
      );
    }
  }
});

test("campaign subject is exactly the approved headline", () => {
  const rendered = templates.renderTemplate("campaign-initial", FULL_FIELDS);
  assert.equal(rendered.subject, "Need a Job or a Narrative?");
});

test("campaign copy states honestly what exists and what does not", () => {
  const rendered = templates.renderTemplate("campaign-initial", FULL_FIELDS);
  assert.match(rendered.text, /A felony shouldn't be the end of your story\./);
  assert.match(rendered.text, /available today/i);
  assert.match(rendered.text, /still being built/i);
  assert.match(rendered.text, /does not guarantee an interview, job offer, or placement/i);
  assert.match(rendered.text, /No payment is required/i);
});

test("employment confirmation carries the honest non-promise notice", () => {
  const rendered = templates.renderTemplate(
    "employment-interest-confirmation",
    FULL_FIELDS,
  );
  assert.match(rendered.text, /developing its employment network/i);
  assert.match(rendered.text, /does not guarantee/i);
});

test("required merge fields are enforced", () => {
  assert.throws(
    () =>
      templates.renderTemplate("campaign-initial", {
        ...FULL_FIELDS,
        firstName: "",
      }),
    /requires merge field/i,
  );
});

test("unsafe links are refused", () => {
  assert.throws(
    () =>
      templates.renderTemplate("campaign-initial", {
        ...FULL_FIELDS,
        link: "javascript:alert(1)",
      }),
    /absolute http/i,
  );
});

test("merge values are html-escaped in the html body", () => {
  const rendered = templates.renderTemplate("campaign-initial", {
    ...FULL_FIELDS,
    firstName: '<script>alert("x")</script>',
  });

  assert.equal(rendered.html.includes("<script>"), false);
  assert.equal(rendered.html.includes("&lt;script&gt;"), true);
});

test("every template carries unsubscribe and postal address", () => {
  for (const [id, template] of Object.entries(templates.EMAIL_TEMPLATES)) {
    const corpus = `${template.text}\n${template.html ?? ""}`;
    assert.match(corpus, /\{\{unsubscribe_url\}\}/, `${id} missing unsubscribe`);
    assert.match(corpus, /\{\{postal_address\}\}/, `${id} missing postal address`);
  }
});

test("compliance audit: shipped templates contain no banned campaign language", () => {
  const issues = templates.auditAllTemplates();
  assert.deepEqual(issues, []);
});

test("compliance audit catches planted violations", () => {
  const urgency = templates.findBannedPhraseIssues("Act now — last chance, limited time!");
  assert.ok(urgency.some((issue) => issue.rule === "manufactured-urgency"));

  const guarantee = templates.findBannedPhraseIssues("We guarantee you a job.");
  assert.ok(guarantee.some((issue) => issue.rule === "guaranteed-outcome"));

  const employers = templates.findBannedPhraseIssues("Our partner employers are waiting.");
  assert.ok(employers.some((issue) => issue.rule === "invented-employers"));
});

test("template ids split cleanly into marketing and transactional", () => {
  assert.ok(templates.MARKETING_TEMPLATE_IDS.includes("campaign-initial"));
  assert.ok(templates.MARKETING_TEMPLATE_IDS.includes("follow-up-day-4"));
  assert.equal(templates.MARKETING_TEMPLATE_IDS.includes("account-confirmation"), false);
  assert.ok(templates.TRANSACTIONAL_TEMPLATE_IDS.includes("account-confirmation"));
});
