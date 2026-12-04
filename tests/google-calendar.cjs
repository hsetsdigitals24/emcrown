// Google Calendar link contract: prefill only generic appointment details and exact times.
/* eslint-disable @typescript-eslint/no-require-imports -- Reuse the installed TypeScript loader. */
require("../scripts/auth.cjs");
const assert = require("node:assert/strict");
const { googleCalendarUrl } = require("../src/features/appointments/google-calendar.ts");

const link = new URL(googleCalendarUrl({
  startUtc: "2026-12-07T17:00:00.000Z",
  endUtc: "2026-12-07T17:30:00.000Z",
  timeZone: "America/New_York",
  location: "[TEST LOCATION]",
}));
assert.equal(link.origin, "https://calendar.google.com");
assert.equal(link.pathname, "/calendar/render");
assert.equal(link.searchParams.get("action"), "TEMPLATE");
assert.equal(link.searchParams.get("text"), "EmCrown Physician Services appointment");
assert.equal(link.searchParams.get("dates"), "20261207T170000Z/20261207T173000Z");
assert.equal(link.searchParams.get("ctz"), "America/New_York");
assert.equal(link.searchParams.get("location"), "[TEST LOCATION]");
assert.equal(link.searchParams.has("details"), false);
assert.throws(() => googleCalendarUrl({
  startUtc: "2026-12-07T17:30:00.000Z",
  endUtc: "2026-12-07T17:00:00.000Z",
  timeZone: "America/New_York",
  location: "[TEST LOCATION]",
}), RangeError);
console.log("Passed: Google Calendar link prefills safe event details and exact times.");
