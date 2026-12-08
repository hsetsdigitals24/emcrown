// Client workspace: load editors on demand and synchronize page navigation without storing drafts locally.
"use client";
import { useRef, useState } from "react";
import dynamic from "next/dynamic";
import { CMS_COPY } from "@/config/cms/copy";
import { findDefinition } from "@/config/cms/registry";
import { cmsRequest } from "@/features/cms/client-api";
import type { CmsRevision, CmsSnapshot, CmsValues } from "@/types/cms";
import type { CmsView } from "@/features/cms/Editor";
import { useWorkspaceHeaderHeight } from "@/features/cms/useWorkspaceHeaderHeight";
import PreviewFrame from "@/features/cms/PreviewFrame";
import CmsPublicationControl from "@/features/cms/CmsPublicationControl";
import ServiceManager from "@/features/cms/ServiceManager";
import AccessRequestPanel from "@/features/auth/AccessRequestPanel";
import type { CmsServiceRecord } from "@/types/cms";
type RequestStatus = "none" | "pending" | "denied" | "unavailable";
const Editor = dynamic(() => import("@/features/cms/Editor"), { ssr: false, loading: () => <p role="status">{CMS_COPY.loading}</p> });
export default function CmsWorkspace({ initial, initialRevisions, initialContext = {}, siteValues, initialServices, canEdit, canPublish, editRequestStatus }: {
  initial: CmsSnapshot; initialRevisions: CmsRevision[]; initialContext?: Record<string, CmsValues>;
  siteValues: CmsValues; initialServices: CmsServiceRecord[]; canEdit: boolean; canPublish: boolean; editRequestStatus: RequestStatus;
}) {
  const [snapshot, setSnapshot] = useState(initial);
  const ref = useRef<HTMLElement>(null);
  useWorkspaceHeaderHeight(ref);
  const [revisions, setRevisions] = useState(initialRevisions);
  const [context, setContext] = useState<Record<string, CmsValues>>({ ...initialContext, [initial.path]: initial.values, "/_site": siteValues });
  const [generation, setGeneration] = useState(0);
  const [error, setError] = useState("");
  const [browse, setBrowse] = useState(false);
  const [tab, setTab] = useState<CmsView>("edit");
  const [previewWidth, setPreviewWidth] = useState<number | null>(null);
  const [workspace, setWorkspace] = useState<"pages" | "services">("pages");
  async function navigate(path: string) {
    setError("");
    const result = await cmsRequest(path);
    if (!result.ok) { setError(CMS_COPY.error); return; }
    setSnapshot(result.snapshot); setRevisions(result.revisions);
    setContext(current => ({ ...current, ...result.context, [path]: result.snapshot.values }));
    setGeneration(value => value + 1);
  }
  return <section ref={ref} className={`cms-workspace${canEdit ? "" : " cms-readonly-workspace"}`} aria-label={CMS_COPY.title}>
    <nav className="cms-workspace-modes" aria-label="CMS workspace">
      <button type="button" aria-pressed={workspace === "pages"} onClick={() => setWorkspace("pages")}>Edit pages</button>
      <button type="button" aria-pressed={workspace === "services"} onClick={() => setWorkspace("services")}>Manage services</button>
    </nav>
    <div hidden={workspace !== "pages"}>
      {!canEdit && <AccessRequestPanel permission="content:edit" status={editRequestStatus}
        label="Edit CMS content" description="Save page content and manage media." />}
      {!canEdit && canPublish && <CmsPublicationControl snapshot={snapshot} onChange={setSnapshot} />}
      {!canEdit ? <PreviewFrame path={initial.path} values={initial.values} siteValues={initial.path === "/_site" ? initial.values : siteValues}
        context={context} browse={false} busy={false} onBrowseChange={() => {}} onSelect={() => {}}
        onNavigate={() => {}} width={null} onWidthChange={() => {}} />
        : <>{error && <p className="cms-error" role="alert">{error}</p>}
          <Editor key={`${snapshot.path}:${generation}`} definition={findDefinition(snapshot.path)!} snapshot={snapshot} revisions={revisions}
            siteValues={context["/_site"]} canPublish={canPublish} context={context} onNavigate={navigate}
            browse={browse} onBrowseChange={setBrowse} tab={tab} onTabChange={setTab}
            previewWidth={previewWidth} onWidthChange={setPreviewWidth}
            onSaved={value => setContext(current => ({ ...current, [value.path]: value.values }))}
            onRestore={(value, history) => { setSnapshot(value); setRevisions(history); setGeneration(current => current + 1); }} />
        </>}
    </div>
    <div hidden={workspace !== "services"}>
      <ServiceManager initialServices={initialServices} canEdit={canEdit} canPublish={canPublish} editRequestStatus={editRequestStatus} />
    </div>
  </section>;
}
