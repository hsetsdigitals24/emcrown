// Server component: load published content and related catalog entries without leaking drafts.
import { publicPhysicianPreview } from "@/features/physicians/public-preview";
import { notFound } from "next/navigation";
import PageContent from "@/features/cms/PageContent";
import { publishedContent, publicCollection, publicValues } from "@/features/cms/public";
import { findDefinition } from "@/config/cms/registry";
import { PHYSICIAN_ENTRIES, ARTICLE_ENTRIES, LEGAL_ENTRIES } from "@/config/cms/content";
import { PRACTICE_SERVICES } from "@/config/pages/services";
import ErrorFallback from "@/components/recovery/ErrorFallback";
import { recoverPublicRead } from "@/lib/db/public-read";

export default async function PublishedPage({ path }: { path: string }) {
  const definition = findDefinition(path);
  if (!definition) notFound();
  const related = path === "/" ? [{ path: "/insurance" }] : path === "/physicians" ? PHYSICIAN_ENTRIES : path === "/resources" ? ARTICLE_ENTRIES : path === "/legal" ? LEGAL_ENTRIES : [];
  const data = await recoverPublicRead(() => Promise.all([
    publishedContent(path, definition.initial), publishedContent("/_site", findDefinition("/_site")!.initial),
    path === "/services" ? publicCollection(PRACTICE_SERVICES.map(entry => entry.path)) : {},
    ...related.map(async entry => {
      const values = await publicValues(entry.path);
      return [entry.path, values === undefined ? findDefinition(entry.path)!.initial : values] as const;
    }),
  ]));
  if (!data) return <ErrorFallback />;
  const [values, siteValues, services, ...context] = data;
  return <PageContent path={path} values={values} siteValues={siteValues} context={{ ...services, ...Object.fromEntries(context) }}
    physicianRecords={path === "/" || path === "/about" ? await publicPhysicianPreview() : undefined} />;
}
