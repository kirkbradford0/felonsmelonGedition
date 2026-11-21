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

function loadTypeScriptModule(relativePath) {
  const filePath = path.join(__dirname, relativePath);
  const source = fs.readFileSync(filePath, "utf8");
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2023,
      esModuleInterop: true,
    },
    fileName: filePath,
  });
  const tempPath = path.join(__dirname, ".compiled-" + path.basename(relativePath) + ".js");
  fs.writeFileSync(tempPath, transpiled.outputText, "utf8");
  try {
    delete require.cache[require.resolve(tempPath)];
    return require(tempPath);
  } finally {
    fs.unlinkSync(tempPath);
  }
}

const schema = loadTypeScriptModule("./mail-schema.ts");

const happyPayload = () => ({
  campaign_id: "campaign-felonsmelon-001",
  sender: {
    user_id: "kirk-001",
    return_address: {
      name: "Kirk B",
      address_line1: "3332 South 1070 East",
      city: "Salt Lake City",
      state: "UT",
      postal_code: "84106",
    },
  },
  recipient: {
    name: "Jane Doe",
    inmate_id: "12345",
    facility_name: "Utah State Prison",
    address_line1: "14425 Bitterbrush Lane",
    city: "Draper",
    state: "UT",
    postal_code: "84020",
  },
  content: {
    subject: "Keep your head up",
    body_text: "You are not alone in there. Write me back.",
  },
});

test("message contract validates the happy-path payload", () => {
  const msg = schema.validateOutboundMessage(happyPayload());
  assert.equal(typeof msg.msg_id, "string");
  assert.equal(msg.campaign_id, "campaign-felonsmelon-001");
});

test("rejects missing recipient.name", () => {
  const payload = happyPayload();
  delete payload.recipient.name;
  assert.throws(() => schema.validateOutboundMessage(payload));
});

test("validateOutboundMessage sets lowercase msg_id", () => {
  const payload = happyPayload();
  payload.msg_id = "MSG_MIXED_Case_001";
  const msg = schema.validateOutboundMessage(payload);
  assert.equal(msg.msg_id, "msg_mixed_case_001");
});

test("same msg_id re-validated twice yields equal canonical results", () => {
  const payload = happyPayload();
  const first = schema.validateOutboundMessage(payload);
  const second = schema.validateOutboundMessage(JSON.parse(JSON.stringify(payload)));
  assert.equal(first.msg_id, second.msg_id);
  assert.equal(schema.canonicalJson(first), schema.canonicalJson(second));
});

test("buildProviderRequest includes from and to", () => {
  const msg = schema.validateOutboundMessage(happyPayload());
  const request = schema.buildProviderRequest(msg);
  assert.equal(request.from.name, "Kirk B");
  assert.equal(request.to.name, "Jane Doe");
  assert.equal(request.external_id, msg.msg_id);
});

test("buildProviderRequest rejects an incomplete mailing address", () => {
  const payload = happyPayload();
  delete payload.recipient.address_line1;
  const msg = schema.validateOutboundMessage(payload);
  assert.throws(() => schema.buildProviderRequest(msg));
});