// Server-only physician records: private ciphertext and a separately approved public projection.
import "server-only";
import { cache } from "react";
import { randomUUID } from "node:crypto";
import { and, desc, eq, isNotNull, sql } from "drizzle-orm";
import { retryPublicRead } from "@/lib/db/public-read";
import { db, type AuthTransaction } from "@/lib/db";
import { physicians, physicianDocuments } from "@/lib/db/clinical";
import { organisations } from "@/lib/db/schema";
import { physicianSchema, physicianWriteSchema } from "@/features/clinical/validation";
import { seal, unseal, clinicalConfigured, privateHash } from "@/features/clinical/encryption";
import { clinicalActor, clinicalEvent } from "@/features/clinical/access";
import { CLINICAL_POLICY } from "@/config/clinical";
import { physicianState } from "@/features/physicians/lifecycle";
import { hasPermission } from "@/config/auth";
import type { ClinicalResult, Physician, PhysicianView, PublicPhysician } from "@/types/clinical";

async function physicianRows(tx: AuthTransaction, organisationId: string, includeDocuments: boolean) {
  const rows = await tx.select().from(physicians).where(eq(physicians.organisationId, organisationId))
    .orderBy(desc(physicians.updatedAt)).limit(CLINICAL_POLICY.pageSize);
  const docs = includeDocuments ? await tx.select({ id: physicianDocuments.id, physicianId: physicianDocuments.physicianId }).from(physicianDocuments)
    .where(eq(physicianDocuments.organisationId, organisationId)).orderBy(desc(physicianDocuments.createdAt)) : [];
  return rows.map(row => {
    const profile = physicianSchema.parse(JSON.parse(unseal(row.profile, row.organisationId, row.id, "physician")));
    const common = { id: row.id, version: row.version, active: row.active, published: Boolean(row.publication) };
    return {
      full: { ...profile, ...common, documentId: docs.find(doc => doc.physicianId === row.id)?.id },
      summary: { fullName: profile.fullName, title: profile.title, specialties: profile.specialties, ...common },
    };
  });
}

export async function listPhysicianDirectory(): Promise<ClinicalResult<PhysicianView[]>> {
  return db().transaction(async tx => {
    const actor = await clinicalActor(tx, "physicians:read"); if (!actor) return { ok: false, code: "denied" };
    const canViewProfile = hasPermission(actor.role, "physicians:profile", actor.permissions);
    const rows = await physicianRows(tx, actor.organisationId, canViewProfile);
    await clinicalEvent(tx, actor.organisationId, "physicians.viewed", actor.userId);
    return { ok: true, data: rows.map(row => canViewProfile ? row.full : row.summary) };
  });
}

export async function listPhysicians(): Promise<ClinicalResult<Physician[]>> {
  return db().transaction(async tx => {
    const actor = await clinicalActor(tx, "physicians:profile"); if (!actor) return { ok: false, code: "denied" };
    const rows = await physicianRows(tx, actor.organisationId, true);
    await clinicalEvent(tx, actor.organisationId, "physicians.viewed", actor.userId);
    return { ok: true, data: rows.map(row => row.full) };
  });
}
export async function writePhysician(input: unknown): Promise<ClinicalResult<{ id: string }>> {
  const parsed = physicianWriteSchema.safeParse(input); if (!parsed.success) return { ok: false, code: "invalid" };
  return db().transaction(async tx => {
    const requiredPermission = parsed.data.operation === "save" ? "physicians:edit" : "physicians:manage";
    const actor = await clinicalActor(tx, requiredPermission); if (!actor) return { ok: false, code: "denied" };
    const { operation, version } = parsed.data;
    let { profile } = parsed.data;
    const id = parsed.data.id ?? randomUUID();
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${actor.organisationId}), hashtext(${id}))`);
    const [row] = await tx.select().from(physicians).where(and(eq(physicians.id, id), eq(physicians.organisationId, actor.organisationId))).for("update");
    if ((row?.version ?? 0) !== version || (parsed.data.id && !row)) return { ok: false, code: "conflict" };
    // Visibility/booking toggles use the locked saved record, never stale client fields.
    if (["unpublish", "archive", "pause", "resume"].includes(operation)) {
      if (!row) return { ok: false, code: "conflict" };
      profile = physicianSchema.parse(JSON.parse(unseal(row.profile, actor.organisationId, id, "physician")));
      profile.active = row.active;
    }
    const { active, published } = physicianState(operation, profile.active, Boolean(row?.publication));
    const { email: _email, phone: _phone, active: _active, notifyAppointments: _notify, ...publicProfile } = profile;
    void _email; void _phone; void _active; void _notify;
    const publication = !published ? null : operation === "publish" ? seal(JSON.stringify(publicProfile), actor.organisationId, id, "publication") : row?.publication ?? null;
    await tx.insert(physicians).values({ id, organisationId: actor.organisationId, profile: seal(JSON.stringify({ ...profile, active }), actor.organisationId, id, "physician"),
      publication, slugHash: privateHash(`physician-slug:${actor.organisationId}:${profile.slug}`), active, version: version + 1 }).onConflictDoUpdate({ target: physicians.id,
      set: { profile: seal(JSON.stringify({ ...profile, active }), actor.organisationId, id, "physician"), publication, slugHash: privateHash(`physician-slug:${actor.organisationId}:${profile.slug}`), active, version: version + 1, updatedAt: new Date() } });
    await clinicalEvent(tx, actor.organisationId, `physicians.${operation}`, actor.userId);
    return { ok: true, data: { id } };
  });
}
export const publicPhysicians = cache(async (): Promise<PublicPhysician[]> => {
  if (!clinicalConfigured()) return [];
  const rows = await retryPublicRead(async () => db().select({ row: {
    id: physicians.id, organisationId: physicians.organisationId, publication: physicians.publication, active: physicians.active,
  } }).from(physicians).innerJoin(organisations, eq(organisations.id, physicians.organisationId))
    .where(and(eq(organisations.key, "emcrown"), isNotNull(physicians.publication))));
  return rows.flatMap(({ row }) => {
    if (!row.publication) return [];
    const raw = JSON.parse(unseal(row.publication, row.organisationId, row.id, "publication"));
    const profile = physicianSchema.parse({ ...raw, email: "", phone: "", active: true });
    const { email: _email, phone: _phone, active: _active, notifyAppointments: _notify, ...safe } = profile; void _email; void _phone; void _active; void _notify;
    return [{ ...safe, id: row.id, bookingAvailable: row.active }];
  });
});
