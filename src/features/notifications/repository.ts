// Server-only notification feed: tenant-scoped operational alerts without patient/contact details.
import "server-only";
import { and, desc, eq, inArray, or } from "drizzle-orm";
import { db } from "@/lib/db";
import { appointmentEvents, appointmentMessages, notificationDelivery } from "@/lib/db/clinical";
import { accessRequests as accessRequestsTable, memberships, ownership, users } from "@/lib/db/schema";
import { clinicalActor, clinicalEvent } from "@/features/clinical/access";
import { NOTIFICATION_EVENTS } from "@/config/notifications";
import { permissionDetails } from "@/config/auth";
import { notificationFeedQuery, type NotificationFeedData } from "@/features/notifications/contracts";
import { emailEventsConfigured } from "@/features/notifications/env";
import { GRANTABLE_PERMISSIONS } from "@/types/auth";
import type { ClinicalResult } from "@/types/clinical";
export async function listNotificationFeed(input: unknown): Promise<ClinicalResult<NotificationFeedData>> {
  const parsed = notificationFeedQuery.safeParse(input);
  if (!parsed.success) return { ok: false, code: "invalid" };
  return db().transaction(async tx => {
    const actor = await clinicalActor(tx, "notifications:read");
    if (!actor) return { ok: false, code: "denied" };
    const events = await tx.select({ id: appointmentEvents.id, action: appointmentEvents.action, at: appointmentEvents.createdAt }).from(appointmentEvents)
      .where(and(eq(appointmentEvents.organisationId, actor.organisationId), inArray(appointmentEvents.action, Object.keys(NOTIFICATION_EVENTS))))
      .orderBy(desc(appointmentEvents.createdAt), desc(appointmentEvents.id)).limit(26).offset(parsed.data.page * 25);
    const fields = { id: appointmentMessages.id, channel: appointmentMessages.channel, kind: appointmentMessages.kind, state: appointmentMessages.state, at: appointmentMessages.updatedAt };
    const attention = emailEventsConfigured()
      ? await tx.select({ ...fields, delivery: notificationDelivery.status }).from(appointmentMessages).leftJoin(notificationDelivery, eq(notificationDelivery.messageId, appointmentMessages.id))
        .where(and(eq(appointmentMessages.organisationId, actor.organisationId), or(eq(appointmentMessages.state, "failed"), inArray(notificationDelivery.status, ["bounced", "complained"]))))
        .orderBy(desc(appointmentMessages.updatedAt), desc(appointmentMessages.id)).limit(20)
      : await tx.select({ ...fields }).from(appointmentMessages).where(and(eq(appointmentMessages.organisationId, actor.organisationId), eq(appointmentMessages.state, "failed")))
        .orderBy(desc(appointmentMessages.updatedAt), desc(appointmentMessages.id)).limit(20);
    const [owner] = actor.role === "super_admin"
      ? await tx.select({ userId: ownership.ownerId }).from(ownership).where(eq(ownership.organisationId, actor.organisationId))
      : [];
    const requests = owner?.userId === actor.userId ? await tx.select({
      id: accessRequestsTable.id, email: users.email, permission: accessRequestsTable.permission, at: accessRequestsTable.createdAt,
    }).from(accessRequestsTable)
      .innerJoin(users, and(eq(users.id, accessRequestsTable.userId), eq(users.active, true)))
      .innerJoin(memberships, and(eq(memberships.userId, accessRequestsTable.userId),
        eq(memberships.organisationId, accessRequestsTable.organisationId), eq(memberships.active, true)))
      .where(and(eq(accessRequestsTable.organisationId, actor.organisationId), eq(accessRequestsTable.status, "pending")))
      .orderBy(desc(accessRequestsTable.createdAt)) : [];
    await clinicalEvent(tx, actor.organisationId, "notifications.viewed", actor.userId);
    return { ok: true, data: { events: events.slice(0, 25).map(event => ({ ...event, at: event.at.toISOString() })),
      attention: attention.map(item => ({ id: item.id, channel: item.channel, kind: item.kind,
        state: "delivery" in item && typeof item.delivery === "string" ? item.delivery : item.state, at: item.at.toISOString() })),
      accessRequests: requests.flatMap(request => {
        const permission = GRANTABLE_PERMISSIONS.find(value => value === request.permission);
        return permission ? [{ id: request.id, email: request.email,
          permission: permissionDetails(permission).label, at: request.at.toISOString() }] : [];
      }),
      page: parsed.data.page, hasMore: events.length > 25 } };
  });
}
