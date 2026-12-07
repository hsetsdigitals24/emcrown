// Server-only readiness: check metadata privileges without reading patient data or claiming email jobs.
import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { DATABASE_RUNTIME_ROLE, DATABASE_SCHEMA } from "@/config/database";
import { assertClinicalRuntime } from "@/features/clinical/runtime";
import { WorkerDiagnosticError, workerDiagnostic, workerFailure } from "@/features/messaging/diagnostics";
const permissions = [
  ["users", "SELECT"], ["memberships", "SELECT"], ["invitations", "SELECT"],
  ["ownership", "SELECT"], ["access_requests", "SELECT"],
  ["admin_email_outbox", "SELECT,UPDATE,DELETE"],
  ["organisations", "SELECT"], ["sessions", "SELECT,DELETE"], ["reset_tokens", "SELECT,DELETE"],
  ["rate_limits", "SELECT,DELETE"], ["mail_outbox", "SELECT,UPDATE,DELETE"], ["audit_events", "INSERT"],
  ["appointments", "SELECT,UPDATE"], ["physicians", "SELECT"],
  ["appointment_messages", "SELECT,UPDATE"], ["appointment_events", "INSERT"], ["sms_suppressions", "SELECT"],
];
export async function assertWorkerRuntime() {
  workerDiagnostic("database.identity_check_started", {
    expectedRole: DATABASE_RUNTIME_ROLE, expectedSchema: DATABASE_SCHEMA,
  });
  let identity: { database: string; role: string };
  try {
    identity = await assertClinicalRuntime();
  } catch (error) {
    const failure = workerFailure(error);
    if (error instanceof Error && error.message === "Staging database permissions are not isolated.") {
      workerDiagnostic("database.identity_check_failed", { code: "STAGING_DATABASE_BOUNDARY_INVALID" });
      throw new WorkerDiagnosticError("STAGING_DATABASE_BOUNDARY_INVALID", ["EMCROWN_DATABASE_SCOPE"]);
    }
    if (error instanceof Error && error.message.startsWith("Clinical booking requires the dedicated least-privilege")) {
      workerDiagnostic("database.identity_check_failed", { code: "DATABASE_ROLE_MISMATCH" });
      throw new WorkerDiagnosticError("DATABASE_ROLE_MISMATCH", ["DATABASE_URL", "EMCROWN_DATABASE_SCOPE"]);
    }
    workerDiagnostic("database.identity_check_failed", { code: failure.code });
    throw error;
  }
  workerDiagnostic("database.identity_check_passed", {
    database: identity.database, role: identity.role, schema: DATABASE_SCHEMA,
  });
  workerDiagnostic("database.permission_check_started", { schema: DATABASE_SCHEMA });
  const checks = permissions.flatMap(([table, operations]) => operations.split(",").map(operation => sql`(${`${DATABASE_SCHEMA}.${table}`}, ${operation})`));
  let rows;
  try {
    rows = await db().execute(sql`select resource, privilege, has_table_privilege(current_user, resource, privilege) as allowed
      from (values ${sql.join(checks, sql`, `)}) as required(resource, privilege)
      union all select ${DATABASE_SCHEMA}, 'USAGE', has_schema_privilege(current_user, ${DATABASE_SCHEMA}, 'USAGE')`);
  } catch (error) {
    workerDiagnostic("database.permission_check_failed", workerFailure(error));
    throw error;
  }
  const missing = rows.filter(row => row.allowed !== true)
    .map(row => `${String(row.resource)}:${String(row.privilege)}`);
  if (missing.length) {
    workerDiagnostic("database.permission_check_failed", {
      code: "DATABASE_PRIVILEGES_MISSING", missing,
    });
    throw new WorkerDiagnosticError("DATABASE_PRIVILEGES_MISSING", ["DATABASE_URL", "EMCROWN_DATABASE_SCOPE"], missing);
  }
  workerDiagnostic("database.permission_check_passed", { checks: rows.length, schema: DATABASE_SCHEMA });
  return { ...identity, schema: DATABASE_SCHEMA };
}

export async function getWorkerQueueCounts() {
  const schema = sql.identifier(DATABASE_SCHEMA);
  const rows = await db().execute(sql`
    select
      (select count(*) from ${schema}.mail_outbox
        where expires_at > now() and attempts < 5 and available_at <= now()) as accounts_due,
      (select count(*) from ${schema}.mail_outbox
        where expires_at > now() and attempts < 5 and available_at > now()) as accounts_future,
      (select count(*) from ${schema}.mail_outbox
        where expires_at <= now() or attempts >= 5) as accounts_expired_or_exhausted,
      (select count(*) from ${schema}.admin_email_outbox
        where expires_at > now() and attempts < 5 and available_at <= now()) as access_requests_due,
      (select count(*) from ${schema}.admin_email_outbox
        where expires_at > now() and attempts < 5 and available_at > now()) as access_requests_future,
      (select count(*) from ${schema}.admin_email_outbox
        where expires_at <= now() or attempts >= 5) as access_requests_expired_or_exhausted,
      (select count(*) from ${schema}.appointment_messages
        where state = 'queued' and available_at <= now()) as appointments_due,
      (select count(*) from ${schema}.appointment_messages
        where state = 'queued' and available_at > now()) as appointments_future,
      (select count(*) from ${schema}.appointment_messages
        where state = 'queued') as appointments_queued_total,
      (select count(*) from ${schema}.appointment_messages
        where state = 'queued' and available_at <= now() and channel = 'email') as appointments_due_email,
      (select count(*) from ${schema}.appointment_messages
        where state = 'queued' and available_at <= now() and channel = 'staff') as appointments_due_staff,
      (select count(*) from ${schema}.appointment_messages
        where state = 'queued' and available_at <= now() and channel = 'physician') as appointments_due_physician,
      (select count(*) from ${schema}.appointment_messages
        where state = 'queued' and available_at <= now() and channel = 'sms') as appointments_due_sms,
      (select count(*) from ${schema}.appointment_messages
        where state = 'failed') as appointments_failed`);
  const row = rows[0];
  if (!row) throw new WorkerDiagnosticError("QUEUE_DIAGNOSTICS_FAILED");
  return Object.fromEntries(Object.entries(row).map(([key, value]) => [key, Number(value)]));
}
