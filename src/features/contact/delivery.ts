// Server-only generic contact receipt; never copy submitted message content into email.
import "server-only";
import nodemailer from "nodemailer";
import { z } from "zod";
import { authEnv } from "@/lib/auth-env";
import { renderEmail } from "@/lib/email-template";
import { EMAIL_COPY } from "@/config/email";
import { deliveryEnv } from "@/features/clinical/env";
import { bookingReviewMode, reviewRecipientAllowed } from "@/features/clinical/review";

export async function sendContactConfirmation(id: string, address: string) {
  if (bookingReviewMode() && !reviewRecipientAllowed(address)) throw new Error("Review delivery recipient is not enabled.");
  const env = deliveryEnv();
  const origin = authEnv().AUTH_ORIGIN;
  const transport = nodemailer.createTransport({
    host: env.CLINICAL_SMTP_HOST,
    port: env.CLINICAL_SMTP_PORT,
    secure: env.CLINICAL_SMTP_PORT === 465,
    requireTLS: true,
    auth: { user: env.CLINICAL_SMTP_USER, pass: env.CLINICAL_SMTP_PASSWORD },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });
  const sent = await transport.sendMail({
    from: env.CLINICAL_SMTP_FROM,
    to: z.email().parse(address),
    subject: EMAIL_COPY.contactReceived,
    headers: { "X-Emcrown-Notification-ID": id },
    text: EMAIL_COPY.contactConfirmation,
    html: renderEmail({ title: EMAIL_COPY.contactReceived, text: EMAIL_COPY.contactConfirmation, origin, actionLabel: "" }),
    messageId: `<contact-${id}@${new URL(origin).hostname}>`,
  });
  if (!sent.accepted?.length) throw new Error("Contact receipt delivery unavailable.");
}
