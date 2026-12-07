// Server-only overview projections: count tenant records and show a short account activity preview.
import "server-only";
import { eq, sql } from "drizzle-orm";
import { hasPermission } from "@/config/auth";
import { OVERVIEW_COPY as copy } from "@/config/admin";
import { db, type AuthTransaction } from "@/lib/db";
import { appointments, physicians } from "@/lib/db/clinical";
import { readSession } from "@/features/auth/session";
import { audit } from "@/features/auth/audit";
import { clinicalEvent } from "@/features/clinical/access";
import { readRecentActivity } from "@/features/activity/repository";

async function appointmentCounts(tx: AuthTransaction, organisationId: string) {
  const [counts] = await tx.select({
    pending: sql<number>`count(*) filter (where ${appointments.status} = 'requested')`.mapWith(Number),
    upcoming: sql<number>`count(*) filter (where ${appointments.status} = 'confirmed' and ${appointments.startAt} >= now())`.mapWith(Number),
  }).from(appointments).where(eq(appointments.organisationId, organisationId));
  return [{ label: copy.pendingAppointments, value: counts.pending }, { label: copy.upcomingAppointments, value: counts.upcoming }];
}

async function physicianCounts(tx: AuthTransaction, organisationId: string) {
  const [counts] = await tx.select({
    published: sql<number>`count(*) filter (where ${physicians.publication} is not null)`.mapWith(Number),
    bookable: sql<number>`count(*) filter (where ${physicians.publication} is not null and ${physicians.active})`.mapWith(Number),
  }).from(physicians).where(eq(physicians.organisationId, organisationId));
  return [{ label: copy.publishedPhysicians, value: counts.published }, { label: copy.bookablePhysicians, value: counts.bookable }];
}

export async function readWorkspaceHighlights() {
  try {
    return await db().transaction(async tx => {
      const actor = await readSession(tx);
      if (actor?.stage !== "full" || !hasPermission(actor.role, "portal:read", actor.permissions)) return null;
      const { organisationId, role, permissions } = actor;
      const [appointments, physicians, activity] = await Promise.all([
        hasPermission(role, "appointments:read", permissions) ? appointmentCounts(tx, organisationId) : undefined,
        hasPermission(role, "physicians:read", permissions) ? physicianCounts(tx, organisationId) : undefined,
        hasPermission(role, "audit:read", permissions) ? readRecentActivity(tx, organisationId) : undefined,
      ]);
      if (appointments) await clinicalEvent(tx, organisationId, "appointments.summary_viewed", actor.userId);
      if (activity) await audit(tx, "audit.viewed", "success", actor);
      return { appointments, physicians, activity };
    });
  } catch {
    console.warn("Workspace highlights could not be loaded.");
    return null;
  }
}

export type WorkspaceHighlights = Awaited<ReturnType<typeof readWorkspaceHighlights>>;
