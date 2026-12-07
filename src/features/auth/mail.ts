// Server-only mail worker: claim encrypted reset jobs with SKIP LOCKED; never log links.
import "server-only";
import nodemailer from "nodemailer";
import { and, eq, gt, lt, lte } from "drizzle-orm";
import { db } from "@/lib/db";
import { accessRequests, adminEmailOutbox, mailOutbox, users, memberships, invitations, ownership } from "@/lib/db/schema";
import { authEnv } from "@/lib/auth-env";
import { decrypt } from "@/features/auth/crypto";
import { audit } from "@/features/auth/audit";
import { HANDOVER_COPY } from "@/config/handover";
import { AUTH_COPY, permissionDetails } from "@/config/auth";
import type { Permission } from "@/types/auth";
import { cleanExpiredAuthData } from "@/features/auth/cleanup";
import { renderEmail } from "@/lib/email-template";
import { EMAIL_COPY } from "@/config/email";
import { reviewRecipientAllowed } from "@/features/clinical/review";
import { workerDiagnostic, workerFailure } from "@/features/messaging/diagnostics";

async function deliverAccessRequestEmails(limit: number, transport: ReturnType<typeof nodemailer.createTransport>, canStart: () => boolean) {
  let processed = 0;
  for (let i = 0; i < Math.min(20, limit); i++) {
    if (!canStart()) break;
    const found = await db().transaction(async tx => {
      const now = new Date();
      const [job] = await tx.select({
        id: adminEmailOutbox.id, requestId: accessRequests.id, requesterId: accessRequests.userId,
        organisationId: accessRequests.organisationId, permission: accessRequests.permission,
        recipientId: adminEmailOutbox.recipientId, role: memberships.role, attempts: adminEmailOutbox.attempts,
      }).from(adminEmailOutbox)
        .innerJoin(accessRequests, eq(accessRequests.id, adminEmailOutbox.requestId))
        .innerJoin(memberships, and(eq(memberships.organisationId, accessRequests.organisationId),
          eq(memberships.userId, accessRequests.userId), eq(memberships.active, true)))
        .innerJoin(ownership, and(eq(ownership.organisationId, accessRequests.organisationId),
          eq(ownership.ownerId, adminEmailOutbox.recipientId)))
        .where(and(gt(adminEmailOutbox.expiresAt, now), lte(adminEmailOutbox.availableAt, now),
          lt(adminEmailOutbox.attempts, 5), eq(accessRequests.status, "pending")))
        .orderBy(adminEmailOutbox.availableAt).for("update", { skipLocked: true }).limit(1);
      if (!job) return false;
      const [recipient] = await tx.select().from(users).where(and(eq(users.id, job.recipientId), eq(users.active, true)));
      const [requester] = await tx.select().from(users).where(and(eq(users.id, job.requesterId), eq(users.active, true)));
      let success = false;
      let failureCode = "SMTP_RECIPIENT_NOT_ACCEPTED";
      try {
        if (!recipient || !requester || !await reviewRecipientAllowed(recipient.email)) throw new Error("Ineligible account");
        const env = authEnv();
        const subject = AUTH_COPY.accessEmailSubject;
        const details = permissionDetails(job.permission as Permission);
        const message = `A team member requested access to ${details.label}.\nRequested by: ${requester.email}.\n\nReview this request in the Emcrown workspace: ${env.AUTH_ORIGIN}/emcrown-admin/security`;
        const delivery = await transport.sendMail({
          from: env.SMTP_FROM, to: recipient.email, subject, text: message,
          html: renderEmail({ title: subject, text: message, origin: env.AUTH_ORIGIN, actionLabel: AUTH_COPY.accessEmailAction }),
        });
        success = Array.isArray(delivery.accepted) && delivery.accepted.some((address: unknown) =>
          typeof address === "string" && address.toLowerCase() === recipient.email.toLowerCase())
          && delivery.rejected.length === 0;
      } catch (error) {
        failureCode = error instanceof Error && error.message === "Ineligible account"
          ? "ACCOUNT_JOB_INELIGIBLE" : workerFailure(error).code;
        if (failureCode === "UNCLASSIFIED") failureCode = "ACCOUNT_EMAIL_ATTEMPT_FAILED";
      }
      if (success) await tx.delete(adminEmailOutbox).where(eq(adminEmailOutbox.id, job.id));
      else await tx.update(adminEmailOutbox).set({ attempts: job.attempts + 1,
        availableAt: new Date(Date.now() + 60000 * 2 ** job.attempts) }).where(eq(adminEmailOutbox.id, job.id));
      await audit(tx, "access.request_email", success ? "success" : "failure", {
        userId: job.requesterId, organisationId: job.organisationId, role: job.role,
      });
      workerDiagnostic("delivery.access_request.completed", {
        outcome: success ? "provider_accepted" : "retry_scheduled",
        ...(success ? {} : { code: failureCode }),
      });
      return true;
    });
    if (!found) break;
    processed++;
  }
  return processed;
}

export async function deliverResetEmails(limit = 20, canStart: () => boolean = () => true) {
  await cleanExpiredAuthData();
  const env = authEnv();
  const transport = nodemailer.createTransport({
    host: env.SMTP_HOST, port: env.SMTP_PORT, secure: env.SMTP_PORT === 465,
    requireTLS: true, auth: { user: env.SMTP_USER, pass: env.SMTP_PASSWORD },
    tls: { rejectUnauthorized: true, minVersion: "TLSv1.2" },
    connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000,
    disableFileAccess: true, disableUrlAccess: true, logger: false, debug: false,
  });
  let processed = await deliverAccessRequestEmails(limit, transport, canStart);
  for (let i = 0; i < Math.min(20, limit - processed); i++) {
    if (!canStart()) break;
    const found = await db().transaction(async tx => {
      const now = new Date();
      const [job] = await tx.select().from(mailOutbox).where(and(gt(mailOutbox.expiresAt, now),
        lte(mailOutbox.availableAt, now), lt(mailOutbox.attempts, 5)))
        .orderBy(mailOutbox.availableAt).for("update", { skipLocked: true }).limit(1);
      if (!job) return false;
      const [user] = await tx.select().from(users).where(eq(users.id, job.userId));
      const members = await tx.select().from(memberships).where(eq(memberships.userId, job.userId));
      const [invitation] = job.kind === "invitation" ? await tx.select().from(invitations)
        .where(and(eq(invitations.userId, job.userId), gt(invitations.expiresAt, new Date()))) : [];
      let success = false;
      let failureCode = "SMTP_RECIPIENT_NOT_ACCEPTED";
      try {
        if (!user || (job.kind === "invitation" ? !invitation || user.active : !user.active)) throw new Error("Ineligible account");
        // Staging restrictions also cover account emails, so testing cannot reach other inboxes.
        if (!reviewRecipientAllowed(user.email)) throw new Error("Ineligible recipient");
        const isInvitation = job.kind === "invitation";
        const subject = isInvitation ? HANDOVER_COPY.invitationSubject : AUTH_COPY.emailSubject;
        const body = isInvitation ? HANDOVER_COPY.invitationBody : AUTH_COPY.emailBody;
        const route = isInvitation ? "accept-invitation" : "reset-password";
        const text = `${body}\n\n${env.AUTH_ORIGIN}/emcrown-admin/${route}#token=${decrypt(job.payload)}`;
        const delivery = await transport.sendMail({ from: env.SMTP_FROM, to: user.email, subject,
          text, html: renderEmail({ title: subject, text, origin: env.AUTH_ORIGIN,
            actionLabel: isInvitation ? EMAIL_COPY.invitation : EMAIL_COPY.reset }) });
        // SMTP may resolve with rejected recipients. Never discard a job without acceptance.
        success = delivery.accepted.some(recipient =>
          recipient.toLowerCase() === user.email.toLowerCase())
          && delivery.rejected.length === 0;
      } catch (error) {
        failureCode = error instanceof Error && error.message === "Ineligible account"
          ? "ACCOUNT_JOB_INELIGIBLE" : workerFailure(error).code;
        if (failureCode === "UNCLASSIFIED") failureCode = "ACCOUNT_EMAIL_ATTEMPT_FAILED";
      }
      if (success) await tx.delete(mailOutbox).where(eq(mailOutbox.id, job.id));
      else await tx.update(mailOutbox).set({ attempts: job.attempts + 1,
        availableAt: new Date(Date.now() + 60000 * 2 ** job.attempts) }).where(eq(mailOutbox.id, job.id));
      workerDiagnostic("delivery.account_message.completed", {
        outcome: success ? "provider_accepted" : "retry_scheduled",
        ...(success ? {} : { code: failureCode }),
      });
      if (invitation) await audit(tx, "auth.invitation_email", success ? "success" : "failure",
        { userId: invitation.userId, organisationId: invitation.organisationId, role: "admin" });
      for (const member of members) await audit(tx, "auth.reset_email", success ? "success" : "failure", { ...member });
      return true;
    });
    if (!found) break;
    processed++;
  }
  return processed;
}
