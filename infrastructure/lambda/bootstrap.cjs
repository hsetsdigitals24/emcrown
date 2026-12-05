// Lambda-only bootstrap: private configuration comes from Lambda's encrypted environment, never event payloads.
/* eslint-disable @typescript-eslint/no-require-imports -- Node.js Lambda entry point. */
const settingNames = new Set([
  "DATABASE_URL", "DATABASE_CA_CERT", "AUTH_ORIGIN", "AUTH_SECRET", "SUPER_ADMIN_EMAIL", "ORGANISATION_NAME",
  "SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASSWORD", "SMTP_FROM", "CLINICAL_ACTIVE_KEY",
  "CLINICAL_ENCRYPTION_KEYS", "CLINICAL_TOKEN_KEY", "CLINICAL_SMTP_HOST", "CLINICAL_SMTP_PORT",
  "CLINICAL_SMTP_USER", "CLINICAL_SMTP_PASSWORD", "CLINICAL_SMTP_FROM", "CLINICAL_STAFF_EMAIL",
  "CLINICAL_RETENTION_DAYS", "CLINICAL_INTEGRATIONS_APPROVED", "CLINICAL_REVIEW_MODE",
  "CLINICAL_REVIEW_EMAILS", "CLINICAL_SMS_ENABLED",
]);
const workerCodes = new Set([
  "INVALID_EVENT", "DELIVERY_FLAG_INVALID", "DATABASE_SCOPE_INVALID", "WORKER_SETTINGS_MISSING",
  "WORKER_ENVIRONMENT_LIMIT", "WORKER_SETTINGS_JSON_INVALID", "WORKER_SETTINGS_NOT_OBJECT",
  "WORKER_SETTINGS_UNKNOWN_KEYS", "WORKER_SETTINGS_NON_STRING", "AUTH_SETTINGS_INVALID",
  "AUTH_CONFIGURATION_INVALID", "AUTH_ORIGIN_REQUIRES_HTTPS", "LIVE_REVIEW_MODE_FORBIDDEN",
  "LIVE_INTEGRATION_APPROVAL_REQUIRED", "CLINICAL_ENCRYPTION_KEYS_INVALID", "CLINICAL_ACTIVE_KEY_INVALID",
  "CLINICAL_TOKEN_KEY_INVALID", "CLINICAL_DELIVERY_SETTINGS_INVALID", "INTEGRATION_APPROVAL_REQUIRED",
  "REVIEW_CONFIGURATION_INVALID", "SMS_MUST_BE_DISABLED", "DATABASE_ROLE_MISMATCH",
  "STAGING_DATABASE_BOUNDARY_INVALID", "DATABASE_PRIVILEGES_MISSING", "DATABASE_CONNECTION_FAILED",
  "QUEUE_DIAGNOSTICS_FAILED", "ACCOUNT_DELIVERY_FAILED", "APPOINTMENT_DELIVERY_FAILED",
  "ACCOUNT_JOB_INELIGIBLE", "ACCOUNT_EMAIL_ATTEMPT_FAILED", "APPOINTMENT_MESSAGE_FAILED",
  "SMS_DISABLED_WITH_DUE_JOB",
  "DATABASE_CLOSE_FAILED", "WORKER_LOAD_FAILED", "WORKER_FAILED",
]);
const providerCodes = new Set([
  "28P01", "42501", "3D000", "3F000", "42P01", "42703", "53300", "XX000",
  "08000", "08001", "08003", "08006", "08004", "ENOTFOUND", "EAI_AGAIN",
  "ECONNREFUSED", "ECONNRESET", "EHOSTUNREACH", "ETIMEDOUT", "CONNECT_TIMEOUT",
  "CERT_HAS_EXPIRED", "SELF_SIGNED_CERT_IN_CHAIN", "UNABLE_TO_VERIFY_LEAF_SIGNATURE",
  "UNABLE_TO_GET_ISSUER_CERT_LOCALLY", "ERR_TLS_CERT_ALTNAME_INVALID",
  "EAUTH", "ESOCKET", "ECONNECTION", "EENVELOPE", "EMESSAGE", "EPROTOCOL",
]);
function diagnostic(step, details = {}) {
  console.log(JSON.stringify({ event: "email_worker_diagnostic", step, ...details }));
}
function failureCode(error) {
  let cause = error;
  for (let depth = 0; cause && depth < 5; depth++, cause = cause.cause) {
    if (typeof cause.code === "string" && (workerCodes.has(cause.code) || providerCodes.has(cause.code))) return cause.code;
    if (typeof cause.code === "string" && /^[0-9A-Z]{5}$/.test(cause.code)) return cause.code;
    if (typeof cause.responseCode === "number" && cause.responseCode >= 400 && cause.responseCode <= 599) return `SMTP_${cause.responseCode}`;
  }
  return "UNCLASSIFIED";
}
function failureFields(error) {
  if (!error || typeof error !== "object" || !Array.isArray(error.fields)) return [];
  return error.fields.filter(field => typeof field === "string" && settingNames.has(field));
}
function failureDetails(error) {
  if (!error || typeof error !== "object" || !Array.isArray(error.details)) return [];
  return error.details.filter(detail => typeof detail === "string" && /^[A-Za-z0-9_.:-]{1,128}$/.test(detail));
}
function codedError(code) {
  return Object.assign(new Error("Worker operation failed."), { code });
}
function createHandler({ loadWorker }) {
  return async (event, context) => {
    let stage = "input";
    let operation = "unknown";
    try {
      if (!event || Object.keys(event).length !== 1 || !["check-configuration", "deliver-email"].includes(event.operation)) {
        throw codedError("INVALID_EVENT");
      }
      operation = event.operation;
      diagnostic("invocation.started", { requestId: context.awsRequestId, operation });
      if (!["true", "false"].includes(process.env.WORKER_DELIVERY_ENABLED)) throw codedError("DELIVERY_FLAG_INVALID");
      if (operation === "deliver-email" && process.env.WORKER_DELIVERY_ENABLED !== "true") {
        diagnostic("delivery.skipped", { requestId: context.awsRequestId, reason: "delivery_disabled" });
        return { disabled: true };
      }
      context.callbackWaitsForEmptyEventLoop = false;
      stage = "configuration";
      const scope = process.env.EMCROWN_DATABASE_SCOPE ?? "live";
      if (!["live", "staging"].includes(scope)) throw codedError("DATABASE_SCOPE_INVALID");
      const environment = { NODE_ENV: process.env.NODE_ENV, WORKER_DELIVERY_ENABLED: process.env.WORKER_DELIVERY_ENABLED,
        EMCROWN_DATABASE_SCOPE: scope, WORKER_SETTINGS_JSON: process.env.WORKER_SETTINGS_JSON };
      diagnostic("configuration.validation_started", {
        requestId: context.awsRequestId, scope, deliveryEnabled: environment.WORKER_DELIVERY_ENABLED,
        nodeEnvironment: environment.NODE_ENV,
      });
      if (typeof environment.WORKER_SETTINGS_JSON !== "string") throw codedError("WORKER_SETTINGS_MISSING");
      const environmentBytes = Buffer.byteLength(JSON.stringify(environment));
      if (environmentBytes > 4096) throw codedError("WORKER_ENVIRONMENT_LIMIT");
      let settings;
      try { settings = JSON.parse(environment.WORKER_SETTINGS_JSON); } catch { throw codedError("WORKER_SETTINGS_JSON_INVALID"); }
      let worker;
      try { worker = loadWorker(); } catch { throw codedError("WORKER_LOAD_FAILED"); }
      const summary = worker.workerSettingsSummary(settings);
      diagnostic("configuration.connection_target", {
        requestId: context.awsRequestId, ...summary,
        settingsBytes: Buffer.byteLength(environment.WORKER_SETTINGS_JSON),
        environmentBytes, vercelComparison: "compare_safe_target_fields_with_vercel_production",
      });
      try {
        worker.configureWorker(settings);
      } catch (error) {
        diagnostic("configuration.validation_failed", {
          requestId: context.awsRequestId, code: failureCode(error),
          fields: failureFields(error), details: failureDetails(error),
        });
        throw error;
      }
      diagnostic("configuration.validation_passed", {
        requestId: context.awsRequestId, providedSettings: summary.providedSettings,
      });
      stage = "worker";
      const result = await worker.runWorker(event, context);
      diagnostic("invocation.completed", { requestId: context.awsRequestId, operation, result });
      console.log("Email worker completed", result);
      return result;
    } catch (error) {
      diagnostic("invocation.failed", {
        requestId: context.awsRequestId, operation, stage, code: failureCode(error),
        fields: failureFields(error), details: failureDetails(error),
      });
      throw new Error("Email worker failed. Review approved configuration and operational monitoring.");
    }
  };
}
exports.createHandler = createHandler;
exports.handler = createHandler({
  loadWorker: () => require("./worker.cjs"),
});
