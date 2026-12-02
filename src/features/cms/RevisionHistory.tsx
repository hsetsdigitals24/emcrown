// Client revision picker: restoration always creates a new draft for separate publication.
"use client";
import { CMS_COPY } from "@/config/cms/copy";
import type { CmsRevision } from "@/types/cms";
import WorkspaceIcon from "@/features/auth/WorkspaceIcon";
export default function RevisionHistory({ revisions, busy, onRestore }: { revisions: CmsRevision[]; busy: boolean; onRestore: (id: string) => void }) {
  return (
    <>
      <header className="cms-panel-title">
        <span className="cms-icon-tile"><WorkspaceIcon name="clock" /></span>
        <h2>{CMS_COPY.history}</h2>
      </header>
      <p>{CMS_COPY.revisionHelp}</p>
      {revisions.length ? (
        <ol role="list">{revisions.map(revision => (
          <li key={revision.id} data-revision-id={revision.id}>
            <div>
              <strong>{revision.action}</strong>
              <time dateTime={revision.createdAt}>
                {new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(revision.createdAt))}
              </time>
            </div>
            <button data-intent="caution" type="button" disabled={busy} onClick={() => onRestore(revision.id)}>
              <WorkspaceIcon name="undo" size={17} />{CMS_COPY.restore}
            </button>
          </li>
        ))}</ol>
      ) : <p className="cms-history-empty">{CMS_COPY.noHistory}</p>}
    </>
  );
}
