// Server page: existing CMS permissions and versioned persistence protect practice details.
import type { Metadata } from "next";
import { authorisedRead } from "@/features/auth/authorize";
import { hasPermission } from "@/config/auth";
import { PRACTICE_EDITOR as copy } from "@/config/practice-editor";
import { loadCms } from "@/features/cms/repository";
import WorkspacePage from "@/features/auth/WorkspacePage";
import PracticeEditor from "@/features/cms/PracticeEditor";
import AccessDenied from "@/features/auth/AccessDenied";
import "@/features/clinical/styles.css";
import "@/features/cms/practice-editor.css";
export const metadata: Metadata = { title: `${copy.title} | Emcrown`, robots: { index: false, follow: false } };
export default async function PracticePage() {
  const result = await authorisedRead("content:edit");
  if (!result.actor) return <AccessDenied permission="content:edit" />;
  const site = await loadCms("/_site");
  return <div className="practice-page">
    <WorkspacePage title={copy.title}>
      <p className="practice-intro">{copy.intro}</p>
      {site.ok ? <PracticeEditor initial={site.snapshot} canPublish={hasPermission(result.actor.role, "content:publish", result.actor.permissions)} />
        : <p className="workspace-panel" role="alert">{copy.loadError}</p>}
    </WorkspacePage>
  </div>;
}
