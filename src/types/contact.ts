// Shared contact contracts used by the visitor form and private inbox.
import type { z } from "zod";
import type { contactMessageSchema } from "@/features/contact/validation";

export type ContactMessage = z.infer<typeof contactMessageSchema>;
export type InboxMessage = ContactMessage & { id: string; receivedAt: Date };
export type ContactResult = "sent" | "invalid" | "challenge" | "limited" | "unavailable";
export type ContactVerification = { siteKey: string; nonce?: string };
