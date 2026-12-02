// Client form: a short address editor reuses CMS versions, permissions and publication.
"use client";
import { useRef, useState } from "react";
import { useConfirmation } from "@/components/ui/useConfirmation";
import { CMS_COPY } from "@/config/cms/copy";
import { LOCATION_FIELDS, PRACTICE_EDITOR as copy, PRACTICE_FIELDS, VISIT_FIELDS, practiceFieldKey, type PracticeField } from "@/config/practice-editor";
import WorkspaceIcon from "@/features/auth/WorkspaceIcon";
import PracticeFields from "@/features/cms/PracticeFields";
import PracticePreview from "@/features/cms/PracticePreview";
import { cmsRequest } from "@/features/cms/client-api";
import { useUnsavedChanges } from "@/features/cms/useUnsavedChanges";
import type { CmsResult, CmsSnapshot } from "@/types/cms";

type PracticeOperation = "save" | "publish";
const errors: Record<Extract<CmsResult, { ok: false }>["code"], string> = {
  conflict: copy.conflict,
  denied: CMS_COPY.denied,
  invalid: copy.invalid,
  unavailable: copy.saveError,
};
const statusIcons = { busy: "clock", dirty: "edit", saved: "check", ready: "fileText" } as const;
const pendingMessages = { save: copy.saving, publish: copy.publishing };
const completedMessages = { save: copy.saved, publish: copy.published };

export default function PracticeEditor({ initial, canPublish }: { initial: CmsSnapshot; canPublish: boolean }) {
  const [saved, setSaved] = useState(initial);
  const [values, setValues] = useState(initial.values);
  const [busy, setBusy] = useState<PracticeOperation>();
  const [error, setError] = useState<keyof typeof errors>();
  const [completed, setCompleted] = useState<PracticeOperation>();
  const inFlight = useRef(false);
  const { confirm, confirmation } = useConfirmation();
  const dirty = PRACTICE_FIELDS.some(field => values[practiceFieldKey(field)] !== saved.values[practiceFieldKey(field)]);
  const conflict = error === "conflict";
  const tone = busy ? "busy" : dirty ? "dirty" : completed ? "saved" : "ready";
  const status = busy ? pendingMessages[busy] : dirty ? copy.dirty : completed ? completedMessages[completed] : copy.ready;
  useUnsavedChanges(dirty);

  function edit(field: PracticeField, value: string) {
    setValues(current => ({ ...current, [practiceFieldKey(field)]: value }));
    if (error === "invalid") setError(undefined);
  }

  async function save(operation: PracticeOperation) {
    if (inFlight.current || conflict || (operation === "publish" && !canPublish)) return;
    inFlight.current = true;
    try {
      if (operation === "publish" && !await confirm({ title: copy.publish, description: copy.publishingHelp, label: copy.publish, intent: "success" })) return;
      setBusy(operation);
      setError(undefined);
      const result = await cmsRequest(saved.path, { path: saved.path, operation, values, version: saved.version });
      if (!result.ok) { setError(result.code); return; }
      setSaved(result.snapshot);
      setValues(result.snapshot.values);
      setCompleted(operation);
    } finally {
      inFlight.current = false;
      setBusy(undefined);
    }
  }

  return (
    <>
      {confirmation}
      <form className="practice-editor" onSubmit={event => { event.preventDefault(); void save("save"); }}>
        <div className="practice-editor-layout">
          <fieldset className="practice-editor-fields" disabled={Boolean(busy)} aria-busy={Boolean(busy)}>
            <PracticeFields title={copy.location} icon="location" fields={LOCATION_FIELDS} values={values} onChange={edit} />
            <PracticeFields title={copy.visit} icon="clock" fields={VISIT_FIELDS} values={values} onChange={edit} />
          </fieldset>
          <PracticePreview values={values} />
        </div>
        <div className="practice-toolbar">
          {error && <div className="practice-save-error">
            <p role="alert"><WorkspaceIcon name="alert" size={18} />{errors[error]}</p>
            {conflict && <button className="clinical-text-button" type="button" onClick={() => window.location.reload()}>{copy.reload}</button>}
          </div>}
          <div className="practice-toolbar-status">
            <p className="practice-status" data-tone={tone} role="status"><WorkspaceIcon name={statusIcons[tone]} size={17} />{status}</p>
            {!canPublish && <p className="practice-draft-help">{copy.draftHelp}</p>}
          </div>
          <div className="practice-actions">
            <button data-intent={canPublish ? "secondary" : "primary"} type="submit" disabled={Boolean(busy) || conflict}>
              <WorkspaceIcon name="save" size={17} />{copy.save}
            </button>
            {canPublish && <button data-intent="success" type="button" disabled={Boolean(busy) || conflict}
              onClick={event => { if (event.currentTarget.form?.reportValidity()) void save("publish"); }}>
              <WorkspaceIcon name="upload" size={17} />{copy.publish}
            </button>}
          </div>
        </div>
      </form>
    </>
  );
}
