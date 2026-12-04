// Public server endpoint: same-origin, rate-limited, verified submissions with private responses.
import { boundedBody, cmsJson } from "@/features/cms/http";
import { publicValues } from "@/features/cms/public";
import { allowAttempt } from "@/features/auth/rate-limit";
import { verifyTurnstile } from "@/lib/turnstile";
import { contactEnv } from "@/features/contact/env";
import { saveContactMessage } from "@/features/contact/repository";
import { sendContactConfirmation } from "@/features/contact/delivery";
import { contactSubmissionSchema } from "@/features/contact/validation";
import { CONTACT_LIMITS, CONTACT_PATH, CONTACT_POLICY } from "@/config/contact";
import { TURNSTILE } from "@/config/turnstile";
import type { ContactResult } from "@/types/contact";

const reply = (result: ContactResult, status: number) => cmsJson({ result }, status);

export async function POST(request: Request) {
  const env = contactEnv();
  if (!env) return reply("unavailable", 503);
  if (request.headers.get("origin") !== env.origin) return reply("invalid", 403);
  if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") return reply("invalid", 415);

  try {
    // On Vercel its overwritten header supplies the visitor IP. The limiter stores a hash.
    const address = request.headers.get("x-vercel-forwarded-for")?.slice(0, 200) ?? "unknown";
    if (!await allowAttempt("contact:submit", address, CONTACT_POLICY.perAddress)
      || !await allowAttempt("contact:global", "public", CONTACT_POLICY.global)) return reply("limited", 429);
    const body: unknown = await boundedBody(request, CONTACT_LIMITS.requestBytes).then(bytes => JSON.parse(bytes.toString("utf8"))).catch(() => null);
    const input = contactSubmissionSchema.safeParse(body);
    if (!input.success) return reply("invalid", 400);
    if (await publicValues(CONTACT_PATH) === null) return reply("unavailable", 503);

    const { id, token, ...message } = input.data;
    if (!await verifyTurnstile(token, { secret: env.TURNSTILE_SECRET_KEY, hostname: new URL(env.origin).hostname, action: TURNSTILE.contactAction })) {
      return reply("challenge", 403);
    }
    const result = await saveContactMessage(id, message);
    if (result === "sent") await sendContactConfirmation(id, message.email);
    return reply(result, result === "sent" ? 200 : result === "invalid" ? 409 : 503);
  } catch {
    // Driver and validation errors can include submitted fields.
    console.error("Contact submission or confirmation email could not be completed.");
    return reply("unavailable", 503);
  }
}
