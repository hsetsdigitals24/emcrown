// Server route: deliver the published About document without a streaming loader.
import PublishedPage from "@/features/cms/PublishedPage";
import { cmsMetadata } from "@/features/cms/metadata";
export async function generateMetadata() { return cmsMetadata("/about"); }
export default function Page() { return <PublishedPage path="/about" />; }
