// Server route: authorize the workspace before passing safe draft projections to the editor.
import type { Metadata } from "next";
import { authorisedRead } from "@/features/auth/authorize";
import WorkspacePage from "@/features/auth/WorkspacePage";
import CmsWorkspace from "@/features/cms/CmsWorkspace";
import { loadCms, loadManagedServices } from "@/features/cms/repository";
import { hasPermission } from "@/config/auth";
import { CMS_COPY } from "@/config/cms/copy";
import AccessDenied from "@/features/auth/AccessDenied";
import { accessRequestState } from "@/features/auth/access";
import "@/features/cms/styles.css";
import "@/features/cms/preview-controls.css";
export const metadata: Metadata = { title: "Website CMS | Emcrown", description: "Private website content editor.", robots: { index: false, follow: false } };
export default async function CmsPage() {
  const result = await authorisedRead("content:read");
  if (!result.actor) return <AccessDenied permission="content:read" />;
  const [page, site, services] = await Promise.all([loadCms("/"), loadCms("/_site"), loadManagedServices()]);
  const canEdit = hasPermission(result.actor.role, "content:edit", result.actor.permissions);
  const editRequestStatus = canEdit ? "none" : await accessRequestState("content:edit");
  return <WorkspacePage title={CMS_COPY.title}>
    {page.ok && site.ok && services.ok ? <CmsWorkspace initial={page.snapshot} initialRevisions={page.revisions} initialContext={page.context} siteValues={site.snapshot.values}
      initialServices={services.services}
      canEdit={canEdit} editRequestStatus={editRequestStatus}
      canPublish={hasPermission(result.actor.role, "content:publish", result.actor.permissions)} /> : <p role="alert">{CMS_COPY.error}</p>}
  </WorkspacePage>;
}
