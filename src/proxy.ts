// Server route guard: reject unknown mock catalog slugs before partial prerender streaming.
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { adminResponse } from "@/features/auth/headers";
import { findDefinition } from "@/config/cms/registry";
import { CONTACT_API_PATH, CONTACT_PATH } from "@/config/contact";

export function proxy(request: NextRequest) {
  if (request.nextUrl.pathname === "/emcrown-admin" || request.nextUrl.pathname.startsWith("/emcrown-admin/")) return adminResponse(request);
  const path = request.nextUrl.pathname;
  if (path === CONTACT_PATH || path === CONTACT_API_PATH) return adminResponse(request);
  if (path === "/book" || path.startsWith("/book/") || path.startsWith("/api/booking")) return adminResponse(request);
  const definition = findDefinition(path);
  const catalogDetail = /^\/(services|physicians|resources)\/[^/]+$/.test(path);
  if (path.startsWith("/physicians/") && catalogDetail && !definition) return NextResponse.next();
  if (!catalogDetail || definition) {
    const headers = new Headers(request.headers);
    // Overwrite any caller-supplied value; the layout uses only our matched pathname.
    headers.delete("x-emcrown-content-path");
    if (path !== "/_site" && definition) headers.set("x-emcrown-content-path", path);
    return NextResponse.next({ request: { headers } });
  }
  // An unmatched static path reaches the root 404 without awaiting dynamic params.
  return NextResponse.rewrite(new URL("/404", request.url), { status: 404 });
}
export const config = { matcher: ["/((?!_next|media|emcrown-admin|favicon.ico|robots.txt|sitemap.xml).*)", "/emcrown-admin/:path*"] };
