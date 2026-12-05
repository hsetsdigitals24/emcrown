// Server-only Lambda settings: accept only known application keys, never AWS credentials or owner database overrides.
import "server-only";
import { z } from "zod";
import { authEnv } from "@/lib/auth-env";
import { clinicalKeys, privateHash } from "@/features/clinical/encryption";
import { deliveryEnv } from "@/features/clinical/env";
import { WorkerDiagnosticError } from "@/features/messaging/diagnostics";
const names = ["DATABASE_URL", "DATABASE_CA_CERT", "AUTH_ORIGIN", "AUTH_SECRET", "SUPER_ADMIN_EMAIL", "ORGANISATION_NAME",
  "SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASSWORD", "SMTP_FROM", "CLINICAL_ACTIVE_KEY", "CLINICAL_ENCRYPTION_KEYS", "CLINICAL_TOKEN_KEY",
  "CLINICAL_SMTP_HOST", "CLINICAL_SMTP_PORT", "CLINICAL_SMTP_USER", "CLINICAL_SMTP_PASSWORD", "CLINICAL_SMTP_FROM", "CLINICAL_STAFF_EMAIL",
  "CLINICAL_RETENTION_DAYS", "CLINICAL_INTEGRATIONS_APPROVED", "CLINICAL_REVIEW_MODE", "CLINICAL_REVIEW_EMAILS", "CLINICAL_SMS_ENABLED"] as const;
const allowedNames = new Set<string>(names);
const settingsSchema = z.partialRecord(z.enum(names), z.string());
function fieldsFromMessage(message: string) {
  const listed = /(?:Check|settings): ([A-Z_, ]+)\./.exec(message)?.[1];
  return listed?.split(", ").filter(name => allowedNames.has(name)) ?? [];
}
function databaseTarget(value: unknown) {
  if (typeof value !== "string") return {};
  try {
    const url = new URL(value);
    const username = decodeURIComponent(url.username);
    const [role, projectRef] = username.split(".");
    const safe = (part: string) => /^[A-Za-z0-9_.-]{1,128}$/.test(part) ? part : "unavailable";
    return {
      databaseHost: safe(url.hostname),
      databaseName: safe(decodeURIComponent(url.pathname.slice(1))),
      databasePort: Number(url.port || 5432),
      databaseRole: safe(role ?? ""),
      ...(projectRef ? { databaseProjectRef: safe(projectRef) } : {}),
    };
  } catch {
    return { databaseTarget: "invalid_url" };
  }
}
function smtpTarget(settings: Record<string, unknown>, hostName: string, portName: string, fromName: string) {
  const hostValue = settings[hostName];
  const fromValue = settings[fromName];
  const safeHost = typeof hostValue === "string" && /^[A-Za-z0-9.-]{1,253}$/.test(hostValue)
    ? hostValue.toLowerCase() : typeof hostValue === "string" && hostValue ? "invalid_host" : "missing";
  const match = typeof fromValue === "string" ? /@([^@\s<>]+)>?$/.exec(fromValue) : null;
  const senderDomain = match && /^[A-Za-z0-9.-]{1,253}$/.test(match[1]) ? match[1].toLowerCase() : "unavailable";
  const port = typeof settings[portName] === "string" && /^\d{1,5}$/.test(settings[portName] as string)
    ? Number(settings[portName]) : "invalid_or_missing";
  return { host: safeHost, port, senderDomain };
}
export function workerSettingsSummary(input: unknown) {
  const settings = input && typeof input === "object" && !Array.isArray(input) ? input : {};
  const record = settings as Record<string, unknown>;
  return {
    providedSettings: names.filter(name => typeof record[name] === "string"),
    ...databaseTarget(record.DATABASE_URL),
    databaseCustomCaPresent: typeof record.DATABASE_CA_CERT === "string" && record.DATABASE_CA_CERT.trim().length > 0,
    authOriginHost: typeof record.AUTH_ORIGIN === "string"
      ? (() => { try { return new URL(record.AUTH_ORIGIN as string).hostname; } catch { return "invalid_url"; } })()
      : "missing",
    accountSmtp: smtpTarget(record, "SMTP_HOST", "SMTP_PORT", "SMTP_FROM"),
    clinicalSmtp: smtpTarget(record, "CLINICAL_SMTP_HOST", "CLINICAL_SMTP_PORT", "CLINICAL_SMTP_FROM"),
  };
}
export function configureWorker(input: unknown) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new WorkerDiagnosticError("WORKER_SETTINGS_NOT_OBJECT");
  }
  const record = input as Record<string, unknown>;
  if (Object.keys(record).some(name => !allowedNames.has(name))) {
    throw new WorkerDiagnosticError("WORKER_SETTINGS_UNKNOWN_KEYS");
  }
  const nonString = Object.keys(record).filter(name => typeof record[name] !== "string");
  if (nonString.length) throw new WorkerDiagnosticError("WORKER_SETTINGS_NON_STRING", nonString);
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) throw new WorkerDiagnosticError("WORKER_SETTINGS_NON_STRING",
    parsed.error.issues.map(issue => String(issue.path[0])));
  // Replace the allowlisted snapshot on each invocation; removed secret values cannot linger in warm processes.
  for (const name of names) delete process.env[name];
  Object.assign(process.env, parsed.data);
  try { authEnv(); } catch (error) {
    if (error instanceof Error && error.message === "Admin authentication requires HTTPS.") {
      throw new WorkerDiagnosticError("AUTH_ORIGIN_REQUIRES_HTTPS", ["AUTH_ORIGIN"]);
    }
    const fields = error instanceof Error ? fieldsFromMessage(error.message) : [];
    throw new WorkerDiagnosticError(fields.length ? "AUTH_SETTINGS_INVALID" : "AUTH_CONFIGURATION_INVALID", fields);
  }
  try { clinicalKeys(); } catch (error) {
    const field = error instanceof Error && error.message === "Clinical active encryption key is missing."
      ? "CLINICAL_ACTIVE_KEY" : "CLINICAL_ENCRYPTION_KEYS";
    throw new WorkerDiagnosticError(field === "CLINICAL_ACTIVE_KEY" ? "CLINICAL_ACTIVE_KEY_INVALID" : "CLINICAL_ENCRYPTION_KEYS_INVALID", [field]);
  }
  try { privateHash("worker-configuration-check"); } catch {
    throw new WorkerDiagnosticError("CLINICAL_TOKEN_KEY_INVALID", ["CLINICAL_TOKEN_KEY"]);
  }
  if ((process.env.EMCROWN_DATABASE_SCOPE ?? "live") === "live") {
    if (process.env.CLINICAL_REVIEW_MODE !== "false") {
      throw new WorkerDiagnosticError("LIVE_REVIEW_MODE_FORBIDDEN", ["CLINICAL_REVIEW_MODE"]);
    }
    if (process.env.CLINICAL_INTEGRATIONS_APPROVED !== "true") {
      throw new WorkerDiagnosticError("LIVE_INTEGRATION_APPROVAL_REQUIRED", ["CLINICAL_INTEGRATIONS_APPROVED"]);
    }
  }
  try { deliveryEnv(); } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message === "Clinical integrations require approval.") {
      throw new WorkerDiagnosticError("INTEGRATION_APPROVAL_REQUIRED", ["CLINICAL_INTEGRATIONS_APPROVED"]);
    }
    if (message === "Engineering review requires SMS to be disabled.") {
      throw new WorkerDiagnosticError("REVIEW_CONFIGURATION_INVALID", ["CLINICAL_REVIEW_MODE", "CLINICAL_SMS_ENABLED"]);
    }
    const fields = fieldsFromMessage(message);
    if (process.env.CLINICAL_REVIEW_MODE === "true" && !fields.length) {
      throw new WorkerDiagnosticError("REVIEW_CONFIGURATION_INVALID", ["CLINICAL_REVIEW_MODE", "CLINICAL_REVIEW_EMAILS"]);
    }
    throw new WorkerDiagnosticError("CLINICAL_DELIVERY_SETTINGS_INVALID", fields);
  }
  if (process.env.CLINICAL_SMS_ENABLED !== "false") {
    throw new WorkerDiagnosticError("SMS_MUST_BE_DISABLED", ["CLINICAL_SMS_ENABLED"]);
  }
}
