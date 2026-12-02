// Client toolbar: page selection, draft status and publishing actions.
import { CMS_COPY as copy } from "@/config/cms/copy";
import { CMS_DEFINITIONS } from "@/config/cms/registry";
import type { CmsOperation } from "@/types/cms";
import WorkspaceIcon from "@/features/auth/WorkspaceIcon";
import EditorActions from "@/features/cms/EditorActions";

const statusIcons = { busy: "clock", error: "alert", dirty: "edit", saved: "check", initial: "fileText" } as const;
export type CmsStatus = keyof typeof statusIcons;

export default function EditorToolbar({ path, busy, canPublish, published, status, tone, reload, onNavigate, onAction }: {
  path: string;
  busy: boolean;
  canPublish: boolean;
  published: boolean;
  status: string;
  tone: CmsStatus;
  reload: boolean;
  onNavigate: (path: string) => void;
  onAction: (operation: CmsOperation) => void;
}) {
  return (
    <div className="cms-toolbar">
      <label className="cms-control cms-page-control">
        <span className="cms-with-icon"><WorkspaceIcon name="website" size={17} />{copy.page}</span>
        <select value={path} disabled={busy} onChange={event => onNavigate(event.target.value)}>
          {CMS_DEFINITIONS.map(page => <option key={page.path} value={page.path}>{page.label}</option>)}
        </select>
      </label>
      <div className="cms-save-status" data-tone={tone} role="status" aria-live="polite">
        <span className="cms-with-icon"><WorkspaceIcon name={statusIcons[tone]} size={17} />{status}</span>
        {reload && <button type="button" disabled={busy} onClick={() => onNavigate(path)}>{copy.retry}</button>}
      </div>
      <EditorActions busy={busy} canPublish={canPublish} published={published} site={path === "/_site"} onAction={onAction} />
    </div>
  );
}
