// Server-only Lambda orchestration: no HTTP endpoint, bounded batches and no raw provider errors.
import "server-only";
import { z } from "zod";
import { assertWorkerRuntime, getWorkerQueueCounts } from "@/features/messaging/runtime";
import { deliverAppointments } from "@/features/appointments/worker";
import { deliverResetEmails } from "@/features/auth/mail";
import { closeDatabase } from "@/lib/db";
import { WorkerDiagnosticError, workerDiagnostic, workerFailure } from "@/features/messaging/diagnostics";
export { configureWorker } from "@/features/messaging/settings";
export { workerSettingsSummary } from "@/features/messaging/settings";
const eventSchema = z.object({ operation: z.enum(["check-configuration", "deliver-email"]) }).strict();
export type WorkerContext = { getRemainingTimeInMillis: () => number };
const services = { assertWorkerRuntime, getWorkerQueueCounts, deliverAppointments, deliverResetEmails, closeDatabase };
export async function runWorker(input: unknown, context: WorkerContext, dependencies = services) {
  const parsed = eventSchema.safeParse(input);
  if (!parsed.success) throw new WorkerDiagnosticError("INVALID_EVENT");
  try {
    workerDiagnostic("database.readiness_check_started");
    const identity = await dependencies.assertWorkerRuntime();
    workerDiagnostic("database.readiness_check_passed", identity);
    workerDiagnostic("queue.count_check_started");
    let queues;
    try {
      queues = await dependencies.getWorkerQueueCounts();
    } catch (error) {
      workerDiagnostic("queue.count_check_failed", workerFailure(error));
      throw error;
    }
    workerDiagnostic("queue.counts", queues);
    if (parsed.data.operation === "check-configuration") {
      workerDiagnostic("readiness.completed", { ready: true });
      return { ready: true };
    }
    // Start no new message close to Lambda termination: killing an in-flight send is ambiguous.
    const canStart = () => context.getRemainingTimeInMillis() > 90000;
    let accounts = 0; let appointments = 0; let failure: unknown;
    if (canStart()) {
      workerDiagnostic("delivery.account_queue_started");
      try {
        accounts = await dependencies.deliverResetEmails(5, canStart);
        workerDiagnostic("delivery.account_queue_completed", { jobsProcessed: accounts });
      } catch (error) {
        failure ??= error;
        workerDiagnostic("delivery.account_queue_failed", workerFailure(error));
      }
    } else workerDiagnostic("delivery.account_queue_skipped", { reason: "lambda_deadline_reserve" });
    if (canStart()) {
      workerDiagnostic("delivery.appointment_queue_started");
      try {
        appointments = await dependencies.deliverAppointments(5, canStart);
        workerDiagnostic("delivery.appointment_queue_completed", { jobsProcessed: appointments });
      } catch (error) {
        failure ??= error;
        workerDiagnostic("delivery.appointment_queue_failed", workerFailure(error));
      }
    } else workerDiagnostic("delivery.appointment_queue_skipped", { reason: "lambda_deadline_reserve" });
    if (failure) throw new Error("Email worker invocation incomplete.", { cause: failure });
    return { accounts, appointments };
  } finally {
    try {
      await dependencies.closeDatabase();
      workerDiagnostic("database.connection_closed");
    } catch (error) {
      workerDiagnostic("database.connection_close_failed", workerFailure(error));
      throw new WorkerDiagnosticError("DATABASE_CLOSE_FAILED");
    }
  }
}
