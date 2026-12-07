// Server-only access management: organisation-scoped grants, requests and owner review.
import "server-only";
import { and, asc, desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { accessRequests, adminEmailOutbox, memberships, ownership, users } from "@/lib/db/schema";
import { audit } from "@/features/auth/audit";
import { hasPermission, permissionDetails } from "@/config/auth";
import { DEFAULT_MEMBER_PERMISSIONS, GRANTABLE_PERMISSIONS, PERMISSIONS, type Permission } from "@/types/auth";
import { readSession } from "@/features/auth/session";
import { freshMfa, lockOwner } from "@/features/auth/step-up";
import { accessRequestSchema } from "@/features/auth/validation";

const requestEmailSeconds = 24 * 60 * 60;

export async function accessRequestState(permission: Permission) {
  const actor = await readSession();
  if (!actor || actor.stage !== "full") return "unavailable" as const;
  const [request] = await db().select({ status: accessRequests.status }).from(accessRequests)
    .where(and(eq(accessRequests.organisationId, actor.organisationId), eq(accessRequests.userId, actor.userId),
      eq(accessRequests.permission, permission)))
    .orderBy(desc(accessRequests.createdAt)).limit(1);
  return request?.status === "pending" ? "pending" : request?.status === "denied" ? "denied" : "none";
}

export async function submitAccessRequest(input: unknown) {
  const parsed = accessRequestSchema.safeParse(input);
  if (!parsed.success) return "invalid" as const;
  return db().transaction(async tx => {
    const actor = await readSession(tx);
    if (!actor || actor.stage !== "full") return "denied" as const;
    if (hasPermission(actor.role, parsed.data.permission, actor.permissions)) return "granted" as const;
    const [existing] = await tx.select({ id: accessRequests.id }).from(accessRequests)
      .where(and(eq(accessRequests.organisationId, actor.organisationId), eq(accessRequests.userId, actor.userId),
        eq(accessRequests.permission, parsed.data.permission), eq(accessRequests.status, "pending"))).limit(1);
    if (existing) return "pending" as const;

    const [owner] = await tx.select({ id: users.id }).from(ownership)
      .innerJoin(memberships, and(eq(memberships.organisationId, ownership.organisationId), eq(memberships.userId, ownership.ownerId)))
      .innerJoin(users, eq(users.id, memberships.userId))
      .where(and(eq(ownership.organisationId, actor.organisationId), eq(memberships.role, "super_admin"),
        eq(memberships.active, true), eq(users.active, true))).limit(1);
    if (!owner) {
      await audit(tx, "access.requested", "failure", actor);
      return "unavailable" as const;
    }

    const [request] = await tx.insert(accessRequests).values({
      organisationId: actor.organisationId, userId: actor.userId, permission: parsed.data.permission,
    }).onConflictDoNothing().returning({ id: accessRequests.id });
    if (!request) return "pending" as const;
    await tx.insert(adminEmailOutbox).values({
      requestId: request.id, recipientId: owner.id,
      expiresAt: new Date(Date.now() + requestEmailSeconds * 1000),
    });
    await audit(tx, "access.requested", "success", actor);
    return "sent" as const;
  });
}

export async function readAccessManagement() {
  return db().transaction(async tx => {
    const actor = await readSession(tx);
    if (!actor || actor.stage !== "full" || actor.role !== "super_admin") return null;
    const [owner] = await tx.select({ userId: ownership.ownerId }).from(ownership)
      .where(eq(ownership.organisationId, actor.organisationId));
    if (owner?.userId !== actor.userId) return null;

    const members = await tx.select({
      id: memberships.userId, email: users.email, role: memberships.role,
      active: memberships.active, permissions: memberships.permissions,
    }).from(memberships).innerJoin(users, eq(users.id, memberships.userId))
      .where(eq(memberships.organisationId, actor.organisationId)).orderBy(asc(users.email));
    const requests = await tx.select({
      id: accessRequests.id, userId: accessRequests.userId, email: users.email,
      permission: accessRequests.permission, createdAt: accessRequests.createdAt,
    }).from(accessRequests).innerJoin(users, eq(users.id, accessRequests.userId))
      .where(and(eq(accessRequests.organisationId, actor.organisationId), eq(accessRequests.status, "pending")))
      .orderBy(desc(accessRequests.createdAt));
    await audit(tx, "members.viewed", "success", actor);
    return {
      members,
      requests: requests.map(request => {
        const permission = PERMISSIONS.find(value => value === request.permission);
        return {
          ...request, createdAt: request.createdAt.toISOString(),
          label: permission ? permissionDetails(permission).label : "Unknown permission",
        };
      }),
    };
  });
}

export async function updateMemberPermissions(input: { memberId: string; permissions: readonly Permission[]; code: string }) {
  return db().transaction(async tx => {
    const actor = await lockOwner(tx);
    if (!actor || !await freshMfa(tx, actor, input.code)) {
      await audit(tx, "members.permissions_updated", "denied", actor ?? undefined);
      return false;
    }
    const [member] = await tx.select().from(memberships).where(and(
      eq(memberships.organisationId, actor.organisationId), eq(memberships.userId, input.memberId),
      eq(memberships.active, true),
    )).for("update");
    if (!member || member.role === "super_admin") {
      await audit(tx, "members.permissions_updated", "denied", actor);
      return false;
    }
    const permissions: Permission[] = [
      ...DEFAULT_MEMBER_PERMISSIONS,
      ...GRANTABLE_PERMISSIONS.filter(permission => input.permissions.includes(permission)),
    ];
    await tx.update(memberships).set({ permissions }).where(and(
      eq(memberships.organisationId, actor.organisationId), eq(memberships.userId, input.memberId),
    ));
    const pending = await tx.select({ id: accessRequests.id, permission: accessRequests.permission }).from(accessRequests)
      .where(and(eq(accessRequests.organisationId, actor.organisationId), eq(accessRequests.userId, input.memberId),
        eq(accessRequests.status, "pending")));
    for (const request of pending) {
      const requestedPermission = GRANTABLE_PERMISSIONS.find(permission => permission === request.permission);
      if (!requestedPermission || !hasPermission(member.role, requestedPermission, permissions)) continue;
      await tx.update(accessRequests).set({ status: "approved", resolvedAt: new Date(), resolvedBy: actor.userId })
        .where(eq(accessRequests.id, request.id));
      await tx.delete(adminEmailOutbox).where(eq(adminEmailOutbox.requestId, request.id));
    }
    await audit(tx, "members.permissions_updated", "success", actor);
    return true;
  });
}

export async function resolveAccessRequest(input: { requestId: string; decision: "approve" | "deny"; code: string }) {
  return db().transaction(async tx => {
    const actor = await lockOwner(tx);
    if (!actor || !await freshMfa(tx, actor, input.code)) {
      await audit(tx, "access.request_resolved", "denied", actor ?? undefined);
      return false;
    }
    const [request] = await tx.select().from(accessRequests).where(and(
      eq(accessRequests.id, input.requestId), eq(accessRequests.organisationId, actor.organisationId),
      eq(accessRequests.status, "pending"),
    )).for("update");
    if (!request) {
      await audit(tx, "access.request_resolved", "denied", actor);
      return false;
    }
    if (input.decision === "approve") {
      const [member] = await tx.select().from(memberships).where(and(
        eq(memberships.organisationId, actor.organisationId), eq(memberships.userId, request.userId),
        eq(memberships.active, true),
      )).for("update");
      if (!member || member.role === "super_admin") {
        await audit(tx, "access.request_resolved", "denied", actor);
        return false;
      }
      const requestedPermission = GRANTABLE_PERMISSIONS.find(permission => permission === request.permission);
      if (!requestedPermission) {
        await audit(tx, "access.request_resolved", "failure", actor);
        return false;
      }
      const permissions = [...new Set([...DEFAULT_MEMBER_PERMISSIONS, ...member.permissions, requestedPermission])];
      await tx.update(memberships).set({ permissions }).where(and(
        eq(memberships.organisationId, actor.organisationId), eq(memberships.userId, request.userId),
      ));
    }
    await tx.update(accessRequests).set({
      status: input.decision === "approve" ? "approved" : "denied",
      resolvedAt: new Date(), resolvedBy: actor.userId,
    }).where(eq(accessRequests.id, request.id));
    await tx.delete(adminEmailOutbox).where(eq(adminEmailOutbox.requestId, request.id));
    await audit(tx, "access.request_resolved", "success", actor);
    return true;
  });
}
