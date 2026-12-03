// Server-only inbox: encrypt visitor data, enforce tenant access and audit each inbox read.
import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { contactMessages } from "@/lib/db/clinical";
import { organisations } from "@/lib/db/schema";
import { constantEqual, seal, unseal } from "@/features/clinical/encryption";
import { cmsActor } from "@/features/cms/access";
import { audit } from "@/features/auth/audit";
import { readSessionToken } from "@/features/auth/session";
import { allowAttempt } from "@/features/auth/rate-limit";
import { CONTACT_POLICY } from "@/config/contact";
import { contactMessageSchema, contactPageSchema } from "@/features/contact/validation";
import type { ContactMessage, InboxMessage } from "@/types/contact";

const PAYLOAD_PURPOSE = "contact-message";

export async function saveContactMessage(id: string, message: ContactMessage) {
  return db().transaction(async tx => {
    const [organisation] = await tx.select({ id: organisations.id }).from(organisations).where(eq(organisations.key, "emcrown"));
    if (!organisation) return "unavailable";
    const data = JSON.stringify(message);
    const [inserted] = await tx.insert(contactMessages).values({
      id, organisationId: organisation.id, payload: seal(data, organisation.id, id, PAYLOAD_PURPOSE),
    }).onConflictDoNothing({ target: [contactMessages.organisationId, contactMessages.id] }).returning({ id: contactMessages.id });
    if (inserted) return "sent";

    // A retry after a lost response must acknowledge only the original message.
    const [existing] = await tx.select({ payload: contactMessages.payload }).from(contactMessages)
      .where(and(eq(contactMessages.organisationId, organisation.id), eq(contactMessages.id, id)));
    return existing && constantEqual(unseal(existing.payload, organisation.id, id, PAYLOAD_PURPOSE), data) ? "sent" : "invalid";
  });
}

export async function readContactInbox(input: unknown) {
  const page = contactPageSchema.safeParse(input);
  const session = await readSessionToken();
  if (!session) return { status: "denied" } as const;
  if (!await allowAttempt("contact:read", session, CONTACT_POLICY.staffReads)) return { status: "unavailable" } as const;

  return db().transaction(async tx => {
    const actor = await cmsActor(tx, "contact:read");
    if (!actor) return { status: "denied" } as const;
    if (!page.success) return { status: "invalid" } as const;
    const found = await tx.select().from(contactMessages).where(eq(contactMessages.organisationId, actor.organisationId))
      .orderBy(desc(contactMessages.receivedAt), desc(contactMessages.id)).limit(CONTACT_POLICY.pageSize + 1)
      .offset((page.data - 1) * CONTACT_POLICY.pageSize);
    const messages: InboxMessage[] = found.slice(0, CONTACT_POLICY.pageSize).map(({ id, organisationId, payload, receivedAt }) => ({
      ...contactMessageSchema.parse(JSON.parse(unseal(payload, organisationId, id, PAYLOAD_PURPOSE))), id, receivedAt,
    }));
    await audit(tx, "contact.viewed", "success", actor);
    return { status: "ok", messages, page: page.data, older: found.length > CONTACT_POLICY.pageSize && page.data < CONTACT_POLICY.maxPage } as const;
  });
}
