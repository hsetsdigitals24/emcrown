// Client controls: publishing actions and local undo/redo stay distinct from saved revisions.
"use client";
import { createUsePuck } from "@puckeditor/core";
import { useRef } from "react";
import { CMS_COPY } from "@/config/cms/copy";
import type { CmsConfig } from "@/features/cms/puck-adapter";
import type { CmsOperation } from "@/types/cms";
import WorkspaceIcon from "@/features/auth/WorkspaceIcon";
const useCmsPuck = createUsePuck<CmsConfig>();
export default function EditorActions({ busy, canPublish, published, site, onAction }: {
  busy: boolean; canPublish: boolean; published: boolean; site: boolean; onAction: (operation: CmsOperation) => void;
}) {
  const history = useCmsPuck(state => state.history);
  const menu = useRef<HTMLDetailsElement>(null);
  const trigger = useRef<HTMLElement>(null);

  function unpublish() {
    if (menu.current) menu.current.open = false;
    trigger.current?.focus();
    onAction("unpublish");
  }

  return (
    <div className="cms-actions" aria-busy={busy}>
      <div className="cms-utility-actions">
        <button className="cms-icon-button" type="button" title={CMS_COPY.undo} aria-label={CMS_COPY.undo}
          onClick={history.back} disabled={busy || !history.hasPast}><WorkspaceIcon name="undo" size={19} /></button>
        <button className="cms-icon-button" type="button" title={CMS_COPY.redo} aria-label={CMS_COPY.redo}
          onClick={history.forward} disabled={busy || !history.hasFuture}><WorkspaceIcon name="redo" size={19} /></button>
        {canPublish && published && !site && (
          <details className="cms-more-actions" ref={menu}
            onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false; }}
            onKeyDown={event => {
              if (event.key !== "Escape" || !event.currentTarget.open) return;
              event.currentTarget.open = false;
              trigger.current?.focus();
            }}>
            <summary ref={trigger} className="cms-icon-button" aria-label={CMS_COPY.pageActions} title={CMS_COPY.pageActions}>
              <WorkspaceIcon name="more" size={21} />
            </summary>
            <div className="cms-action-menu">
              <button data-intent="danger" type="button" onClick={unpublish} disabled={busy}>
                <WorkspaceIcon name="close" size={17} />{CMS_COPY.unpublish}
              </button>
            </div>
          </details>
        )}
      </div>
      <div className="cms-save-actions">
        <button data-intent="primary" type="button" onClick={() => onAction("save")} disabled={busy}>
          <WorkspaceIcon name="save" size={17} />{CMS_COPY.save}
        </button>
        {canPublish && <button data-intent="success" type="button" onClick={() => onAction("publish")} disabled={busy}>
          <WorkspaceIcon name="upload" size={17} />{CMS_COPY.publish}
        </button>}
      </div>
    </div>
  );
}
