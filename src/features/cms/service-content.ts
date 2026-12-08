// Shared service CMS adapters: cards stay editable as an ordered, bounded list.
import { defineContent, applyContent } from "@/features/cms/fields";
import { PRACTICE_SERVICES } from "@/config/pages/services";
import { SERVICE_ENTRIES } from "@/config/pages/service-guides";
import type { CmsDefinition, CmsValues } from "@/types/cms";
import type { PracticeService } from "@/types/service";

export const MAX_SERVICE_DETAIL_CARDS = 50;
const SERVICE_PATH = /^\/services\/([a-z0-9]+(?:-[a-z0-9]+)*)$/;
const CARD_COUNT = "content.items.count";
const CARD_KEY = /^content\.items\.(\d+)$/;
const GUIDE_PATHS = new Set(SERVICE_ENTRIES.map(entry => entry.path));

export function serviceSlug(path: string) {
  return SERVICE_PATH.exec(path)?.[1];
}

export function isManagedServicePath(path: string) {
  const slug = serviceSlug(path);
  return Boolean(slug && slug.length <= 80 && !GUIDE_PATHS.has(path));
}

export function serviceForPath(path: string): PracticeService | undefined {
  if (!isManagedServicePath(path)) return undefined;
  const existing = PRACTICE_SERVICES.find(service => service.path === path);
  if (existing) return existing;
  const slug = serviceSlug(path)!;
  return {
    path,
    slug,
    title: "New service",
    description: "",
    hero: { status: "draft", isMock: true, image: { src: "/media/hero-care.jpg", alt: "" } },
    items: [],
    action: { label: "Book appointment", href: "/book" },
    showExplore: true,
  };
}

function cardCount(values: unknown, fallback: number): number | null {
  if (!values || typeof values !== "object" || Array.isArray(values)) return fallback;
  const record = values as Record<string, unknown>;
  const storedCount = record[CARD_COUNT];
  if (storedCount === undefined) {
    const highestIndex = Object.keys(record).reduce((highest, key) => {
      const match = CARD_KEY.exec(key);
      return match ? Math.max(highest, Number(match[1])) : highest;
    }, -1);
    if (highestIndex < 0) return fallback;
    const count = highestIndex + 1;
    return Number.isSafeInteger(count) && count <= MAX_SERVICE_DETAIL_CARDS ? count : null;
  }
  if (typeof storedCount !== "string" || !/^(?:0|[1-9]\d*)$/.test(storedCount)) return null;
  const count = Number(storedCount);
  return Number.isSafeInteger(count) && count <= MAX_SERVICE_DETAIL_CARDS ? count : null;
}

export function serviceDefinition(path: string, values?: unknown): CmsDefinition | undefined {
  const service = serviceForPath(path);
  if (!service) return undefined;
  const count = cardCount(values, service.items.length);
  const safeCount = count ?? 0;
  const definition = defineContent(path, service.title, { content: { ...service, items: [] } });
  const initial: CmsValues = {
    ...definition.initial,
    [CARD_COUNT]: String(safeCount),
  };
  const record = values && typeof values === "object" && !Array.isArray(values)
    ? values as Record<string, unknown>
    : {};
  for (let index = 0; index < safeCount; index += 1) {
    const key = `content.items.${index}`;
    const value = record[key];
    initial[key] = typeof value === "string" ? value : service.items[index] ?? "";
  }
  return { ...definition, fields: definition.fields.filter(field => !field.key.startsWith("content.items.")), initial };
}

export function serviceValues(service: PracticeService): CmsValues {
  const values = defineContent(service.path, service.title, { content: service }).initial;
  values[CARD_COUNT] = String(service.items.length);
  return values;
}

export function serviceFromValues(path: string, values: CmsValues): PracticeService | undefined {
  const seed = serviceForPath(path);
  if (!seed) return undefined;
  const content = applyContent({ content: { ...seed, items: [] } }, values).content;
  const count = cardCount(values, seed.items.length);
  if (count === null) return undefined;
  const items = Array.from({ length: count }, (_, index) => values[`content.items.${index}`] ?? "");
  return { ...content, items };
}

export function serviceCardCountFromValues(values: CmsValues) {
  return cardCount(values, -1);
}
