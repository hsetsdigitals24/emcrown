// Server layout: published navigation, appointment banner and footer for public routes.
import { practiceFooter } from "@/lib/practice";
import SiteLayout from "@/components/layout/SiteLayout";
import { SITE_SEED } from "@/config/cms/content";
import { CLOSING } from "@/config/home-content";
import { publishedContent, publicValues } from "@/features/cms/public";
import { applyContent } from "@/features/cms/fields";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { findDefinition } from "@/config/cms/registry";

export default async function PublicSiteLayout({ children }: { children: React.ReactNode }) {
  // Check visibility before any loading boundary can stream a 200 response.
  const path = (await headers()).get("x-emcrown-content-path");
  if (path && findDefinition(path) && await publicValues(path) === null) notFound();
  const [site, homeValues] = await Promise.all([publishedContent("/_site", SITE_SEED), publicValues("/")]);
  const { closing } = applyContent({ closing: CLOSING }, homeValues ?? {});
  const footer = practiceFooter(site.footer, site.practice);
  return <SiteLayout navigation={site.navigation} footer={footer} closing={closing}>{children}</SiteLayout>;
}
