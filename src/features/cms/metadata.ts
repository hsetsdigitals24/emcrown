// Server metadata adapter: title and description follow published content; indexing remains gated.
import "server-only";
import type { Metadata } from "next";
import { HOME_METADATA } from "@/config/home-content";
import { SITE_SETTINGS } from "@/config/practice";
import { findDefinition } from "@/config/cms/registry";
import { publishedContent } from "@/features/cms/public";
export async function cmsMetadata(path: string): Promise<Metadata> {
  const definition = findDefinition(path);
  if (!definition) return {};
  const values = await publishedContent(path, definition.initial);
  const pageTitle = values["metadata.title"] ?? values[path === "/book" ? "copy.title" : "content.title"];
  const title = path === "/" ? pageTitle ?? HOME_METADATA.title : `${pageTitle} | Emcrown Physician Services`;
  const body = values["metadata.description"] ?? (path === "/" ? HOME_METADATA.description : values[path === "/book" ? "copy.introduction" : "content.description"]);
  const description = path.startsWith("/services/") ? body || pageTitle : body;
  const url = `${SITE_SETTINGS.url}${path}`;
  return { title, description, alternates: { canonical: url }, openGraph: { title, description, url, type: "website" }, robots: { index: false, follow: false } };
}
