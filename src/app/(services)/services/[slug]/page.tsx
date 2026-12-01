// Server detail route: allowlisted CMS entries, published content and metadata.
import { notFound } from "next/navigation";
import PublishedPage from "@/features/cms/PublishedPage";
import { cmsMetadata } from "@/features/cms/metadata";
import { SERVICE_ENTRIES } from "@/config/cms/content";
import { PRACTICE_SERVICES } from "@/config/pages/services";
import { findDefinition } from "@/config/cms/registry";
type Props = { params: Promise<{ slug: string }> };
export function generateStaticParams() { return [...PRACTICE_SERVICES, ...SERVICE_ENTRIES].map(entry => ({ slug: entry.slug })); }
async function contentPath(params: Props["params"]) {
  const path = `/services/${(await params).slug}`;
  if (!findDefinition(path)) notFound();
  return path;
}
export async function generateMetadata({ params }: Props) { return cmsMetadata(await contentPath(params)); }
export default async function DetailPage({ params }: Props) { return <PublishedPage path={await contentPath(params)} />; }
