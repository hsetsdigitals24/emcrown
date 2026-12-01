// Server route: published CMS content with shared rendering and metadata.
import PublishedPage from "@/features/cms/PublishedPage";
import { cmsMetadata } from "@/features/cms/metadata";
import { SERVICES_SEED } from "@/config/pages/services";
export async function generateMetadata() { return cmsMetadata(SERVICES_SEED.path); }
export default function Page() { return <PublishedPage path={SERVICES_SEED.path} />; }
