// Authenticated CMS endpoint: list service drafts and their publication state.
import { readSessionToken } from "@/features/auth/session";
import { allowAttempt } from "@/features/auth/rate-limit";
import { cmsJson } from "@/features/cms/http";
import { loadManagedServices } from "@/features/cms/repository";

export async function GET() {
  const token = await readSessionToken();
  if (!token) return cmsJson({ ok: false, code: "denied" }, 401);
  try {
    if (!await allowAttempt("cms:services:read:global", "cms", 3000)
      || !await allowAttempt("cms:services:read", token, 240)) {
      return cmsJson({ ok: false, code: "denied" }, 429);
    }
    const result = await loadManagedServices();
    return cmsJson(result, result.ok ? 200 : result.code === "denied" ? 403 : 503);
  } catch {
    return cmsJson({ ok: false, code: "unavailable" }, 503);
  }
}
