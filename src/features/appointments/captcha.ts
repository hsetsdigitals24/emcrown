// Server-only bot verification: only an opaque challenge token is sent to the configured provider.
import "server-only";
import { z } from "zod";
import { liveBookingEnv } from "@/features/clinical/env";
import { authEnv } from "@/lib/auth-env";
import { TURNSTILE } from "@/config/turnstile";

const verification = z.object({
  success: z.boolean(), hostname: z.string().optional(), action: z.string().optional(),
  "error-codes": z.array(z.string()).optional(),
});

function failed(reason: "request-failed" | "secret-rejected" | "token-rejected" | "hostname-mismatch" | "action-mismatch") {
  console.warn("Booking security check failed at Siteverify", reason);
  return false;
}

export async function verifyBookingCaptcha(token: string) {
  const env = liveBookingEnv();
  try {
    const result = await fetch(TURNSTILE.origin + "/turnstile/v0/siteverify", {
      method: "POST", body: new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY, response: token }),
      cache: "no-store", redirect: "error", signal: AbortSignal.timeout(10000),
    });
    const value = verification.safeParse(await result.json());
    if (!result.ok || !value.success) return failed("request-failed");
    if (!value.data.success) {
      return failed(value.data["error-codes"]?.some(code => code === "missing-input-secret" || code === "invalid-input-secret") ? "secret-rejected" : "token-rejected");
    }
    if (value.data.hostname !== new URL(authEnv().AUTH_ORIGIN).hostname) return failed("hostname-mismatch");
    if (value.data.action !== TURNSTILE.action) return failed("action-mismatch");
    return true;
  } catch { return failed("request-failed"); }
}
