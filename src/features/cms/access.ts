// Server-only CMS boundary: current MFA session and role checks inside every transaction.
import "server-only";
import { readSession, readSessionToken } from "@/features/auth/session";
import { hasPermission } from "@/config/auth";
import type { AuthTransaction } from "@/lib/db";
import type { Permission } from "@/types/auth";
import { eq } from "drizzle-orm";
import { sessions } from "@/lib/db/schema";
import { audit } from "@/features/auth/audit";
export async function cmsActor(tx: AuthTransaction, permission: Permission = "content:read") {
  if (!await readSessionToken()) return null;
  const actor = await readSession(tx);
  if (actor?.stage !== "full") return null;
  if (!hasPermission(actor.role, permission, actor.permissions)) {
    await audit(tx, "access.denied", "denied", actor);
    return null;
  }
  await tx.update(sessions).set({ lastSeenAt: new Date() }).where(eq(sessions.tokenHash, actor.tokenHash));
  return actor;
}
