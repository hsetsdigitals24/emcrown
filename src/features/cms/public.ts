// Server-only public reads: drafts never reach public routes or shared caches.
import "server-only";
import { and, eq, inArray, like } from "drizzle-orm";
import { notFound } from "next/navigation";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { retryPublicRead } from "@/lib/db/public-read";
import { db } from "@/lib/db";
import { cmsDocuments, organisations } from "@/lib/db/schema";
import { authConfigured } from "@/lib/auth-env";
import { applyContent } from "@/features/cms/fields";
import { storedValues } from "@/features/cms/validation";
import { PRACTICE_SERVICES } from "@/config/pages/services";
import { isManagedServicePath, serviceFromValues } from "@/features/cms/service-content";
import type { PracticeService } from "@/types/service";
// Version the cache when editorial field shapes change; old snapshots must not linger.
// Cache only published snapshots. Nonce CSP requires Cache Components to remain disabled.
const cachedPublication = unstable_cache(async (path: string) => {
  const [row] = await retryPublicRead(async () => db().select({ published: cmsDocuments.published, withdrawn: cmsDocuments.withdrawn }).from(cmsDocuments)
    .innerJoin(organisations, eq(organisations.id, cmsDocuments.organisationId))
    .where(and(eq(organisations.key, "emcrown"), eq(cmsDocuments.path, path))).limit(1));
  return row ?? null;
}, ["cms-public-v6"], { tags: ["cms:public"], revalidate: 3600 });
// Catalog cards use one read for all published snapshots, including withdrawals.
const cachedCollection = unstable_cache(async (paths: string[]) => {
  return retryPublicRead(async () => db().select({ path: cmsDocuments.path, published: cmsDocuments.published, withdrawn: cmsDocuments.withdrawn }).from(cmsDocuments)
    .innerJoin(organisations, eq(organisations.id, cmsDocuments.organisationId))
    .where(and(eq(organisations.key, "emcrown"), inArray(cmsDocuments.path, paths))));
}, ["cms-public-collection-v1"], { tags: ["cms:public"], revalidate: 3600 });
const cachedServiceRows = unstable_cache(async () => {
  return retryPublicRead(async () => db().select({ path: cmsDocuments.path, published: cmsDocuments.published, withdrawn: cmsDocuments.withdrawn })
    .from(cmsDocuments).innerJoin(organisations, eq(organisations.id, cmsDocuments.organisationId))
    .where(and(eq(organisations.key, "emcrown"), like(cmsDocuments.path, "/services/%"))));
}, ["cms-public-services-v1"], { tags: ["cms:public"], revalidate: 3600 });

export async function publicCollection(paths: string[]) {
  if (!paths.length || !authConfigured()) return {};
  const rows = await cachedCollection(paths);
  return Object.fromEntries(rows.flatMap(row => {
    if (row.withdrawn) return [[row.path, null] as const];
    return row.published ? [[row.path, storedValues(row.path, row.published)] as const] : [];
  }));
}

export async function publishedPracticeServices(): Promise<PracticeService[]> {
  if (!authConfigured()) return PRACTICE_SERVICES;
  const rows = await cachedServiceRows();
  const byPath = new Map(rows.filter(row => isManagedServicePath(row.path)).map(row => [row.path, row]));
  const knownPaths = new Set(PRACTICE_SERVICES.map(service => service.path));
  const services = PRACTICE_SERVICES.flatMap(seed => {
    const row = byPath.get(seed.path);
    if (row?.withdrawn) return [];
    if (!row?.published) return [seed];
    const values = storedValues(seed.path, row.published);
    const service = values && serviceFromValues(seed.path, values);
    return service ? [service] : [];
  });
  const custom = rows.flatMap(row => {
    if (!isManagedServicePath(row.path) || knownPaths.has(row.path) || row.withdrawn || !row.published) return [];
    const values = storedValues(row.path, row.published);
    const service = values && serviceFromValues(row.path, values);
    return service ? [service] : [];
  });
  return [...services, ...custom];
}

export const publicValues = cache(async (path: string) => {
  if (!authConfigured()) return undefined;
  const row = await cachedPublication(path);
  if (!row) return undefined;
  return row.withdrawn ? null : row.published ? storedValues(path, row.published) : undefined;
});
export async function publishedContent<T>(path: string, seed: T): Promise<T> {
  const values = await publicValues(path);
  // Unpublishing is explicit. A never-published saved draft preserves the starter site.
  if (values === null && path !== "/_site") notFound();
  return values ? applyContent(seed, values) : seed;
}
