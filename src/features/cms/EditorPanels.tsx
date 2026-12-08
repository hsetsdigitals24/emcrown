// Client composition: synchronize Puck fields, preview, revision controls and mobile tabs.
"use client";
import { useConfirmation } from "@/components/ui/useConfirmation";
import { useToast } from "@/components/ui/ToastProvider";
import { useAutosave } from "@/features/cms/useAutosave";
import { createUsePuck } from "@puckeditor/core";
import { useCallback, useRef, useState } from "react";
import { CMS_COPY } from "@/config/cms/copy";
import { cmsRequest } from "@/features/cms/client-api";
import { fieldGroups, fromPuckData, type CmsConfig } from "@/features/cms/puck-adapter";
import { useUnsavedChanges } from "@/features/cms/useUnsavedChanges";
import EditorToolbar from "@/features/cms/EditorToolbar";
import EditorSettings from "@/features/cms/EditorSettings";
import PreviewFrame from "@/features/cms/PreviewFrame";
import RevisionHistory from "@/features/cms/RevisionHistory";
import WorkspaceIcon from "@/features/auth/WorkspaceIcon";
import type { CmsView, EditorProps } from "@/features/cms/Editor";
import type { CmsOperation } from "@/types/cms";
const useCmsPuck = createUsePuck<CmsConfig>();
const views = [
  { id: "edit", label: CMS_COPY.editTab, icon: "edit" },
  { id: "preview", label: CMS_COPY.preview, icon: "eye" },
  { id: "history", label: CMS_COPY.historyTab, icon: "clock" },
] as const;

export default function EditorPanels(props: EditorProps) {
  const { definition, canPublish, onNavigate, onSaved, onRestore, browse, onBrowseChange, tab, onTabChange } = props;
  const notify = useToast();
  const { confirm, confirmation } = useConfirmation();
  const data = useCmsPuck(state => state.appState.data);
  const dispatch = useCmsPuck(state => state.dispatch);
  const values = { ...props.snapshot.values, ...fromPuckData(definition, data) };
  const [snapshot, setSnapshot] = useState(props.snapshot);
  const [revisions, setRevisions] = useState(props.revisions);
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);
  const [message, setMessage] = useState("");
  const [selected, setSelected] = useState("");
  const [selectionCount, setSelectionCount] = useState(0);
  const panels = useRef<HTMLDivElement>(null);
  const tabs = useRef<HTMLDivElement>(null);
  // PostgreSQL JSONB may reorder keys, so compare field values rather than serialization.
  const dirty = definition.fields.some(field => values[field.key] !== snapshot.values[field.key]);
  const failed = [CMS_COPY.conflict, CMS_COPY.invalid, CMS_COPY.error, CMS_COPY.denied].some(value => value === message);
  const status = busy ? CMS_COPY.busy : failed ? message : dirty ? CMS_COPY.dirty : message || (snapshot.version ? CMS_COPY.saved : CMS_COPY.seed);
  const tone = busy ? "busy" : failed ? "error" : dirty ? "dirty" : snapshot.version ? "saved" : "initial";
  useUnsavedChanges(dirty);
  useAutosave({ content: JSON.stringify(values), dirty, busy,
    blocked: message === CMS_COPY.conflict || message === CMS_COPY.invalid || message === CMS_COPY.denied,
    retry: message === CMS_COPY.error, save: () => mutate("save", undefined, true) });
  const select = useCallback((field: string) => {
    const target = definition.fields.find(item => item.key === field);
    if (!target || inFlight.current) return;
    dispatch({ type: "setUi", ui: { itemSelector: { index: fieldGroups(definition).indexOf(target.group) } } });
    setSelected(field); setSelectionCount(count => count + 1); onTabChange("edit");
  }, [definition, dispatch, setSelected, onTabChange, setSelectionCount]);
  const navigate = useCallback(async (path: string) => {
    if (inFlight.current || (dirty && !window.confirm(CMS_COPY.leave))) return;
    inFlight.current = true; setBusy(true);
    try { await onNavigate(path); } finally { inFlight.current = false; setBusy(false); }
  }, [dirty, onNavigate]);
  function changeView(value: CmsView) {
    if (value === tab) return;
    onTabChange(value);
    const panel = panels.current;
    if (panel && tabs.current && panel.getBoundingClientRect().top < tabs.current.getBoundingClientRect().bottom) {
      requestAnimationFrame(() => panel.scrollIntoView({ block: "start", behavior: "instant" }));
    }
  }

  async function mutate(operation: CmsOperation, revisionId?: string, automatic = false) {
    if (inFlight.current) return;
    inFlight.current = true; setBusy(true);
    try {
      const description = operation === "publish" ? CMS_COPY.publishConfirm : operation === "unpublish" ? CMS_COPY.unpublishConfirm : operation === "restore" ? CMS_COPY.restoreConfirm : "";
      const label = operation === "unpublish" ? CMS_COPY.unpublish : operation === "restore" ? CMS_COPY.restore : CMS_COPY.publish;
      if (description && !await confirm({ title: label, description, label, intent: operation === "unpublish" ? "danger" : operation === "restore" ? "caution" : "success" })) return;
      setMessage("");
      const result = await cmsRequest(definition.path, { path: definition.path, operation, version: snapshot.version, values, revisionId });
      if (!result.ok) {
        const error = result.code === "conflict" ? CMS_COPY.conflict : result.code === "invalid" ? CMS_COPY.invalid : result.code === "denied" ? CMS_COPY.denied : CMS_COPY.error;
        setMessage(error); notify(error); return;
      }
      setSnapshot(result.snapshot); setRevisions(result.revisions); onSaved(result.snapshot);
      const feedback = operation === "publish" ? CMS_COPY.published : operation === "unpublish" ? CMS_COPY.unpublished : automatic ? CMS_COPY.autosaved : CMS_COPY.saved;
      setMessage(feedback); notify(feedback, true);
      if (operation === "restore") onRestore(result.snapshot, result.revisions);
    } finally { inFlight.current = false; setBusy(false); }
  }
  return (
    <>
      {confirmation}
      <EditorToolbar path={definition.path} busy={busy} canPublish={canPublish} published={snapshot.published}
        status={status} tone={tone} reload={message === CMS_COPY.conflict} onNavigate={path => void navigate(path)}
        onAction={operation => void mutate(operation)} />
      <div className="cms-view-tabs" ref={tabs} role="group" aria-label={CMS_COPY.views}>
        {views.map(view => (
          <button type="button" id={`cms-tab-${view.id}`} aria-controls={`cms-panel-${view.id}`}
            aria-pressed={tab === view.id} key={view.id} onClick={() => changeView(view.id)}>
            <WorkspaceIcon name={view.icon} size={18} />{view.label}
          </button>
        ))}
      </div>
      <div ref={panels} className="cms-panels" data-tab={tab}>
        <section id="cms-panel-edit" className="cms-settings" hidden={tab !== "edit"} aria-label={CMS_COPY.settings}>
          <EditorSettings definition={definition} selected={selected} selectionCount={selectionCount} onSelect={select} busy={busy} />
        </section>
        <section id="cms-panel-history" className="cms-history" hidden={tab !== "history"} aria-label={CMS_COPY.history}>
          <RevisionHistory revisions={revisions} busy={busy} onRestore={id => void mutate("restore", id)} />
        </section>
        <section id="cms-panel-preview" className="cms-preview" aria-label={CMS_COPY.previewTitle}>
          <PreviewFrame path={definition.path} values={values} siteValues={definition.path === "/_site" ? values : props.siteValues} context={props.context}
            width={props.previewWidth} onWidthChange={props.onWidthChange} busy={busy}
            browse={browse} onBrowseChange={onBrowseChange} onSelect={select} onNavigate={path => void navigate(path)} />
        </section>
      </div>
    </>
  );
}
