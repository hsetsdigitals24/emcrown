// Shared validation boundary: field allowlists prevent structure, script and URL injection.
import { RETIRED_STARTER_COPY } from "@/features/cms/legacy-copy";
import { z } from "zod";
import { definitionForValues, findDefinition } from "@/config/cms/registry";
import { CMS_POLICY } from "@/config/cms/copy";
import { isManagedServicePath, MAX_SERVICE_DETAIL_CARDS, serviceCardCountFromValues, serviceForPath } from "@/features/cms/service-content";
import type { CmsValues } from "@/types/cms";
export const pathSchema = z.string().max(200).refine(path => Boolean(findDefinition(path)));
export const valuesSchema = z.record(z.string().max(200), z.string().max(CMS_POLICY.maxText));
export const operationSchema = z.object({
  path: pathSchema, operation: z.enum(["save", "publish", "unpublish", "restore"]),
  version: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
  values: valuesSchema.optional(), revisionId: z.uuid().optional(),
}).strict();
export function isSafeLink(value: string) {
  if (!value) return true;
  if (/[\u0000-\u0020\u007f\\]/.test(value)) return false;
  if (/^\/(?!\/)/.test(value) || /^#[\w-]*$/.test(value)) return true;
  try { return ["https:", "mailto:", "tel:"].includes(new URL(value).protocol); } catch { return false; }
}
export function validateValues(path: string, input: unknown): CmsValues | null {
  const parsed = valuesSchema.safeParse(input);
  if (!parsed.success || JSON.stringify(parsed.data).length > CMS_POLICY.maxDocumentBytes) return null;
  const values = parsed.data;
  if (isManagedServicePath(path)) {
    const count = serviceCardCountFromValues(values);
    if (count === null || count < 0 || count > MAX_SERVICE_DETAIL_CARDS) return null;
    if (!values["content.title"]?.trim() || values["content.title"].length > 160) return null;
  }
  const definition = definitionForValues(path, values);
  if (!definition) return null;
  if (path === "/_site" && ["practice.locations.0.address", "practice.locations.0.label"].some(key => !values[key]?.trim() || values[key].length > 500)) return null;
  const keys = Object.keys(definition.initial);
  if (Object.keys(values).length !== keys.length || keys.some(key => values[key] === undefined)) return null;
  const fields = new Map(definition.fields.map(field => [field.key, field]));
  for (const key of keys) {
    const value = values[key];
    const field = fields.get(key);
    if (!field) continue;
    // A seed with empty media (for example a missing headshot) can remain empty.
    if (field.media && (value || definition.initial[key]) && (!/^\/media\/[\w/.-]+\.(jpe?g|png|webp)$/i.test(value) || value.split("/").some(segment => segment === "." || segment === ".."))) return null;
    if (field.link && !isSafeLink(value)) return null;
  }
  return values;
}
// Stored revisions may predate added/removed fields. Only known fields survive a schema evolution.
export function storedValues(path: string, input: unknown): CmsValues | null {
  const parsed = valuesSchema.safeParse(input);
  if (!findDefinition(path) || !parsed.success) return null;
  let stored = parsed.data;
  if (isManagedServicePath(path)) {
    let count = serviceCardCountFromValues(stored);
    if (count === null) return null;
    if (count < 0) {
      const seed = serviceForPath(path);
      if (!seed) return null;
      count = seed.items.length;
      stored = { ...stored, "content.items.count": String(count) };
      for (let index = 0; index < count; index += 1) {
        const key = `content.items.${index}`;
        if (stored[key] === undefined) stored[key] = seed.items[index] ?? "";
      }
    }
    for (const key of Object.keys(stored)) {
      const match = /^content\.items\.(\d+)$/.exec(key);
      if (match && Number(match[1]) >= count) delete stored[key];
    }
    const serviceDefinition = definitionForValues(path, stored);
    if (!serviceDefinition) return null;
  }
  const definition = definitionForValues(path, stored);
  if (!definition) return null;
  const known = Object.fromEntries(Object.keys(definition.initial)
    .filter(key => stored[key] !== undefined)
    .map(key => [key, stored[key]]));
  // Retired six-item navigation snapshots must not shift labels onto the new routes.
  if (path === "/_site" && parsed.data["navigation.items.5.href"] !== undefined) {
    for (const field of definition.fields) {
      if (field.key.startsWith("navigation.items.") || field.key.startsWith("navigation.home.") || field.key.startsWith("footer.links.")) {
        known[field.key] = definition.initial[field.key];
      }
    }
  }
  // Four-item menus predate the physician link at position 2: move later items along and keep staff edits.
  if (path === "/_site" && parsed.data["navigation.items.3.href"] !== undefined && parsed.data["navigation.items.4.href"] === undefined) {
    for (const part of ["label", "href"]) {
      known[`navigation.items.4.${part}`] = parsed.data[`navigation.items.3.${part}`];
      known[`navigation.items.3.${part}`] = parsed.data[`navigation.items.2.${part}`];
      known[`navigation.items.2.${part}`] = definition.initial[`navigation.items.2.${part}`];
    }
  }
  // Retire only the old insurance guide; preserve unrelated staff edits and route IDs.
  const prefix = path === "/" ? "services.items.4." : path === "/services/service-5" ? "content." : null;
  if (prefix && known[`${prefix}title`] === "Checking insurance and visit costs") {
    for (const key of Object.keys(known)) {
      if (key.startsWith(prefix)) delete known[key];
    }
  }
  for (const change of RETIRED_STARTER_COPY) {
    if (change.path === path && known[change.key] === change.before) known[change.key] = definition.initial[change.key];
  }
  return validateValues(path, { ...definition.initial, ...known });
}
