// Public read-only status endpoint: rate limited and never returns clinical details.
import { clinicalBody, clinicalJson } from "@/features/clinical/http";
import { publicBookingAllowed } from "@/features/appointments/public-http";
import { trackAppointment } from "@/features/appointments/tracking";

export async function POST(request: Request) {
  try {
    if (!await publicBookingAllowed(request, "track")) return clinicalJson({ ok: false, code: "denied" }, 429);
    const result = await trackAppointment(await clinicalBody(request));
    return clinicalJson(result, result.ok ? 200 : result.code === "unavailable" ? 503 : 400);
  } catch {
    return clinicalJson({ ok: false, code: "unavailable" }, 503);
  }
}
