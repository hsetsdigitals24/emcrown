// Server boundary: validate public submissions and stored message payloads.
import { z } from "zod";
import { CONTACT_LIMITS, CONTACT_POLICY } from "@/config/contact";

export const contactMessageSchema = z.object({
  name: z.string().trim().min(1).max(CONTACT_LIMITS.name).regex(/^[^\r\n\u0000]+$/u),
  email: z.string().trim().max(CONTACT_LIMITS.email).pipe(z.email()),
  message: z.string().trim().min(1).max(CONTACT_LIMITS.message).refine(value => !value.includes("\u0000")),
});

export const contactSubmissionSchema = z.strictObject({
  ...contactMessageSchema.shape,
  id: z.uuidv4(),
  token: z.string().min(1).max(CONTACT_LIMITS.token),
});

export const contactPageSchema = z.string().regex(/^[1-9]\d{0,4}$/).transform(Number)
  .pipe(z.number().max(CONTACT_POLICY.maxPage)).default(1);
