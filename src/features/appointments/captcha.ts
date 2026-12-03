// Server-only booking adapter: bind the shared Turnstile verifier to the booking action.
import "server-only";
import { TURNSTILE } from "@/config/turnstile";
import { liveBookingEnv } from "@/features/clinical/env";
import { authEnv } from "@/lib/auth-env";
import { verifyTurnstile } from "@/lib/turnstile";

export function verifyBookingCaptcha(token: string) {
  return verifyTurnstile(token, {
    secret: liveBookingEnv().TURNSTILE_SECRET_KEY,
    hostname: new URL(authEnv().AUTH_ORIGIN).hostname,
    action: TURNSTILE.action,
  });
}
