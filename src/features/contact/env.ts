// Server-only configuration: reuse the existing Turnstile and encryption settings.
import "server-only";
import { z } from "zod";
import { authEnv } from "@/lib/auth-env";
import { clinicalConfigured } from "@/features/clinical/encryption";

const keys = z.object({ TURNSTILE_SITE_KEY: z.string().trim().min(10), TURNSTILE_SECRET_KEY: z.string().trim().min(10) });

export function contactEnv() {
  const result = keys.safeParse(process.env);
  if (!result.success || !clinicalConfigured()) return;
  try {
    return { ...result.data, origin: authEnv().AUTH_ORIGIN };
  } catch {
    return;
  }
}
