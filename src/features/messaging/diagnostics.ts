// Server-only worker diagnostics: allowlisted categories and metadata only, never raw errors or message data.
import "server-only";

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

export class WorkerDiagnosticError extends Error {
  readonly code: string;
  readonly fields: string[];
  readonly details: string[];

  constructor(code: string, fields: string[] = [], details: string[] = []) {
    const message = code === "INVALID_EVENT" ? "Invalid worker operation."
      : code === "WORKER_SETTINGS_NOT_OBJECT" || code === "WORKER_SETTINGS_UNKNOWN_KEYS" || code === "WORKER_SETTINGS_NON_STRING"
        ? "Worker settings are invalid."
        : code === "DATABASE_ROLE_MISMATCH" ? "Clinical booking requires the dedicated least-privilege runtime database role."
          : code === "DATABASE_PRIVILEGES_MISSING" ? "Email worker database permissions are incomplete."
            : "Worker settings are incomplete.";
    super(message);
    this.name = "WorkerDiagnosticError";
    this.code = workerCodes.has(code) ? code : "WORKER_FAILED";
    this.fields = fields.filter(field => settingNames.has(field));
    this.details = details.filter(detail => /^[A-Za-z0-9_.:-]{1,128}$/.test(detail));
  }
}

export function workerDiagnostic(step: string, details: Record<string, unknown> = {}) {
  console.log(JSON.stringify({ event: "email_worker_diagnostic", step, ...details }));
}

export function workerFailure(error: unknown) {
  const providerCodes = new Set([
    "28P01", "42501", "3D000", "3F000", "42P01", "42703", "53300", "XX000",
    "08000", "08001", "08003", "08006", "08004", "ENOTFOUND", "EAI_AGAIN",
    "ECONNREFUSED", "ECONNRESET", "EHOSTUNREACH", "ETIMEDOUT", "CONNECT_TIMEOUT",
    "CERT_HAS_EXPIRED", "SELF_SIGNED_CERT_IN_CHAIN", "UNABLE_TO_VERIFY_LEAF_SIGNATURE",
    "UNABLE_TO_GET_ISSUER_CERT_LOCALLY", "ERR_TLS_CERT_ALTNAME_INVALID",
    "EAUTH", "ESOCKET", "ECONNECTION", "EENVELOPE", "EMESSAGE", "EPROTOCOL",
  ]);
  let cause: unknown = error;
  for (let depth = 0; cause && depth < 5; depth++) {
    if (cause instanceof WorkerDiagnosticError) {
      return { code: cause.code, fields: cause.fields, details: cause.details };
    }
    const record = typeof cause === "object" ? cause as Record<string, unknown> : undefined;
    if (typeof record?.code === "string" && providerCodes.has(record.code)) {
      return { code: record.code, fields: [], details: [] };
    }
    if (typeof record?.code === "string" && /^[0-9A-Z]{5}$/.test(record.code)) {
      return { code: record.code, fields: [], details: [] };
    }
    if (typeof record?.responseCode === "number" && record.responseCode >= 400 && record.responseCode <= 599) {
      return { code: `SMTP_${record.responseCode}`, fields: [], details: [] };
    }
    cause = record?.cause;
  }
  return { code: "UNCLASSIFIED", fields: [], details: [] };
}
