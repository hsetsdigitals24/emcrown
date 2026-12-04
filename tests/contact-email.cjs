// Contact receipt contract test: fake SMTP transport and fictional recipients only.
/* eslint-disable @typescript-eslint/no-require-imports -- Reuse the server TypeScript loader. */
require("../scripts/auth.cjs");
const assert = require("node:assert/strict");
const Module = require("node:module");
const { randomUUID } = require("node:crypto");

Object.assign(process.env, {
  DATABASE_URL: "postgres://test:test@localhost:5432/test",
  AUTH_ORIGIN: "https://emcrown.example.test",
  AUTH_SECRET: "a".repeat(64),
  SUPER_ADMIN_EMAIL: "admin@example.test",
  ORGANISATION_NAME: "[TEST ORGANISATION]",
  SMTP_HOST: "localhost",
  SMTP_PORT: "587",
  SMTP_USER: "test",
  SMTP_PASSWORD: "test",
  SMTP_FROM: "staff@example.test",
  CLINICAL_SMTP_HOST: "localhost",
  CLINICAL_SMTP_PORT: "587",
  CLINICAL_SMTP_USER: "test",
  CLINICAL_SMTP_PASSWORD: "test",
  CLINICAL_SMTP_FROM: "staff@example.test",
  CLINICAL_STAFF_EMAIL: "staff@example.test",
  CLINICAL_RETENTION_DAYS: "365",
  CLINICAL_INTEGRATIONS_APPROVED: "true",
  CLINICAL_REVIEW_MODE: "false",
});

let transportOptions;
let delivered;
const originalLoad = Module._load;
Module._load = function (request, ...args) {
  if (request === "nodemailer") return {
    createTransport(options) {
      transportOptions = options;
      return { sendMail: async message => { delivered = message; return { accepted: [message.to] }; } };
    },
  };
  return originalLoad.call(this, request, ...args);
};

const { sendContactConfirmation } = require("../src/features/contact/delivery.ts");
const { EMAIL_COPY } = require("../src/config/email.ts");

async function run() {
  const id = randomUUID();
  await sendContactConfirmation(id, "visitor@example.test");
  assert.equal(transportOptions.requireTLS, true);
  assert.equal(delivered.to, "visitor@example.test");
  assert.equal(delivered.subject, EMAIL_COPY.contactReceived);
  assert.equal(delivered.text, EMAIL_COPY.contactConfirmation);
  assert.equal(delivered.headers["X-Emcrown-Notification-ID"], id);
  assert.ok(!delivered.text.includes("Fictional private message"));
  assert.ok(!delivered.html.includes("Fictional private message"));
  console.log("Passed: contact receipt uses TLS and contains no submitted message content.");
}

run().catch(error => { console.error(error); process.exitCode = 1; });
