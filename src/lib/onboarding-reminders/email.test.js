const assert = require("node:assert/strict");
const path = require("node:path");
const test = require("node:test");
const { loadTypeScriptModule } = require("../test-utils/load-typescript-module");

const { buildOnboardingReminderEmail } = loadTypeScriptModule("./email.ts", __dirname);

const baseInput = {
  day: 3,
  recipientEmail: "member@example.com",
  reminderToken: "abc123token",
  origin: "https://www.felonsmelon.com",
};

test("day 1 email uses welcome subject line", () => {
  const content = buildOnboardingReminderEmail({ ...baseInput, day: 1 });
  assert.match(content.subject, /Day 1/);
  assert.match(content.subject, /Felon's Melon/);
});

test("later reminder emails use check-in subject line", () => {
  const content = buildOnboardingReminderEmail({ ...baseInput, day: 7 });
  assert.match(content.subject, /Day 7 check-in/);
});

test("reminder email links include encoded token and CTA paths", () => {
  const token = "token+with/special&chars";
  const content = buildOnboardingReminderEmail({
    ...baseInput,
    reminderToken: token,
  });

  assert.equal(
    content.fineUrl,
    "https://www.felonsmelon.com/reminder/ok?token=token%2Bwith%2Fspecial%26chars",
  );
  assert.match(
    content.feedbackUrl,
    /^https:\/\/www\.felonsmelon\.com\/contact\?token=token%2Bwith%2Fspecial%26chars&source=onboarding-reminder-day-3$/,
  );
  assert.match(content.text, /things are fine/i);
  assert.match(content.html, /Share feedback/);
});

test("display name prefers profile name over email local part", () => {
  const named = buildOnboardingReminderEmail({
    ...baseInput,
    recipientName: "  Kirk Bradford  ",
  });
  assert.match(named.text, /^Hi Kirk Bradford,/m);

  const derived = buildOnboardingReminderEmail({
    ...baseInput,
    recipientName: null,
    recipientEmail: "kirkbradford0@gmail.com",
  });
  assert.match(derived.text, /^Hi Kirkbradford0,/m);
});