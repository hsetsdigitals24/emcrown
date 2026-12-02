// Public diagnostics: record only a bounded, rate-limited failure category.
import { z } from "zod";
import { CHALLENGE_FAILURES } from "@/config/turnstile";
import { liveBookingConfigured } from "@/features/clinical/env";
import { publicBookingAllowed } from "@/features/appointments/public-http";
import { boundedBody } from "@/features/cms/http";
import { clinicalJson } from "@/features/clinical/http";

const feedback = z.object({ failure: z.enum(CHALLENGE_FAILURES) }).strict();

export async function POST(request: Request) {
  try {
    if (!liveBookingConfigured() || !await publicBookingAllowed(request, "challenge-feedback")) {
      return clinicalJson({ ok: false, code: "denied" }, 403);
    }
    const parsed = feedback.safeParse(JSON.parse((await boundedBody(request, 256)).toString("utf8")));
    if (!parsed.success) return clinicalJson({ ok: false, code: "invalid" }, 400);
    console.warn("Booking security check failed in browser", parsed.data.failure);
    return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  } catch { return clinicalJson({ ok: false, code: "invalid" }, 400); }
}
