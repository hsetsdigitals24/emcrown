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
import ErrorFallback from "@/components/recovery/ErrorFallback";
import { SITE_FOOTER, SITE_NAVIGATION } from "@/config/site-shell";
import { recoverPublicRead } from "@/lib/db/public-read";

export default async function PublicSiteLayout({ children }: { children: React.ReactNode }) {
  const path = (await headers()).get("x-emcrown-content-path");
  const data = await recoverPublicRead(async () => {
    // Check visibility before any loading boundary can stream a 200 response.
    if (path && findDefinition(path) && await publicValues(path) === null) notFound();
    return Promise.all([publishedContent("/_site", SITE_SEED), publicValues("/")]);
  });
  if (!data) return (
    <SiteLayout navigation={SITE_NAVIGATION} footer={SITE_FOOTER} closing={null} currentPath={path ?? undefined}>
      <ErrorFallback booking={path === "/book"} />
    </SiteLayout>
  );
  const [site, homeValues] = data;
  const { closing } = applyContent({ closing: CLOSING }, homeValues ?? {});
  const footer = practiceFooter(site.footer, site.practice);
  return <SiteLayout navigation={site.navigation} footer={footer} closing={closing}>{children}</SiteLayout>;
}
