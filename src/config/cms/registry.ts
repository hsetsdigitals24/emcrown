// Shared page registry: editor discovery, validation and rendering use the same field keys.
import { defineContent } from "@/features/cms/fields";
import { isManagedServicePath, serviceDefinition } from "@/features/cms/service-content";
import { HOME_SEED, SITE_SEED, BOOKING_SEED, PAGE_SEEDS, SERVICE_ENTRIES, PHYSICIAN_ENTRIES, ARTICLE_ENTRIES, LEGAL_ENTRIES } from "@/config/cms/content";
import { ABOUT_SEED } from "@/config/pages/about";
import { PRACTICE_SERVICES, SERVICES_SEED } from "@/config/pages/services";
export const CMS_DEFINITIONS = [
  defineContent("/", "Home", HOME_SEED),
  defineContent(ABOUT_SEED.path, ABOUT_SEED.metadata.title, ABOUT_SEED),
  defineContent(SERVICES_SEED.path, SERVICES_SEED.metadata.title, SERVICES_SEED),
  defineContent("/book", "Booking", BOOKING_SEED),
  ...Object.entries(PAGE_SEEDS).map(([path, seed]) => defineContent(path, seed.content.title, seed)),
  ...PRACTICE_SERVICES.map(service => serviceDefinition(service.path)!),
  ...[...SERVICE_ENTRIES, ...PHYSICIAN_ENTRIES, ...ARTICLE_ENTRIES, ...LEGAL_ENTRIES].map(content => defineContent(content.path, content.title, { content })),
  defineContent("/_site", "Site settings · navigation, footer & contact", SITE_SEED),
];
export function findDefinition(path: string) {
  return CMS_DEFINITIONS.find(entry => entry.path === path)
    ?? (isManagedServicePath(path) ? serviceDefinition(path) : undefined);
}
export function definitionForValues(path: string, values?: unknown) {
  return isManagedServicePath(path) ? serviceDefinition(path, values) : findDefinition(path);
}
