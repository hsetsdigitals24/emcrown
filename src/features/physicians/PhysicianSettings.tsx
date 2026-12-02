// Client list actions: native confirmation dialog keeps lifecycle changes explicit.
"use client";
import { useId, useRef, useState } from "react";
import { z } from "zod";
import type { Physician } from "@/types/clinical";
import { CLINICAL_COPY as c } from "@/config/clinical";
import { PHYSICIAN_FORM as copy } from "@/config/clinical-form";
import { physicianSchema } from "@/features/clinical/validation";
import { clinicalRequest } from "@/features/clinical/client";
import { useToast } from "@/components/ui/ToastProvider";
import { physicianBookingStatus, type PhysicianOperation } from "@/features/physicians/lifecycle";
import { physicianName } from "@/lib/physician-name";
import Spinner from "@/components/ui/Spinner";

export default function PhysicianSettings({ physician, onChanged }: {
  physician: Physician; onChanged: (physician: Physician, operation: PhysicianOperation) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId(); const descriptionId = useId();
  const [operation, setOperation] = useState<PhysicianOperation>("unpublish");
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const notify = useToast();
  const booking = physicianBookingStatus(physician);
  const label = operation === "unpublish" ? c.unpublish : operation === "publish" ? copy.show : operation === "pause" ? c.archive : copy.resume;
  const description = operation === "unpublish" ? copy.withdrawHelp : operation === "publish" ? copy.showHelp : operation === "pause" ? copy.pauseHelp : copy.resumeHelp;
  const effect = operation === "publish" ? physician.active ? copy.visibleBooking : copy.visiblePaused : operation === "resume" ? physician.published ? copy.visibleBooking : copy.hiddenBooking : "";
  const buttonClass = operation === "unpublish" ? "physician-withdraw" : operation === "pause" ? "physician-archive" : "";
  function confirm(action: PhysicianOperation) {
    setOperation(action); dialog.current?.showModal();
  }
  async function apply() {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    try {
      const result = await clinicalRequest("/emcrown-admin/physicians/api", z.object({ id: z.uuid() }), {
        id: physician.id, version: physician.version, profile: physicianSchema.strip().parse(physician), operation,
      });
      if (!result.ok) { notify(result.code === "conflict" ? c.conflict : c.error); return; }
      onChanged(physician, operation);
      dialog.current?.close();
      notify(copy.changed, true);
    } finally { pending.current = false; setBusy(false); }
  }
  return <details className="physician-disclosure"><summary>{copy.settings}</summary>
    <p>{copy.visibility}: {physician.published ? copy.visible : copy.hidden}</p>
    <div className="clinical-actions"><button data-intent={physician.published ? "danger" : "success"} type="button" className={physician.published ? "physician-withdraw" : ""} onClick={() => confirm(physician.published ? "unpublish" : "publish")}>{physician.published ? c.unpublish : copy.show}</button></div>
    <p>{booking.label}</p>
    {!physician.published && <p>{copy.bookingHiddenHelp}</p>}
    <div className="clinical-actions"><button data-intent={physician.active ? "caution" : "success"} type="button" className={physician.active ? "physician-archive" : ""} onClick={() => confirm(physician.active ? "pause" : "resume")}>{physician.active ? c.archive : copy.resume}</button></div>
    <dialog ref={dialog} className="physician-confirm clinical-panel" aria-labelledby={titleId} aria-describedby={descriptionId}
      onCancel={event => { if (busy) event.preventDefault(); }}>
      <h2 id={titleId}>{label}: {physicianName(physician)}?</h2>
      <p id={descriptionId}>{description}{effect && <> {effect}</>}</p>
      <div className="clinical-actions">
        <button data-intent="secondary" autoFocus type="button" className="clinical-secondary" disabled={busy} onClick={() => dialog.current?.close()}>{c.cancel}</button>
        <button data-intent={operation === "unpublish" ? "danger" : operation === "pause" ? "caution" : "success"} type="button" className={`inline-flex items-center gap-2 ${buttonClass}`}
          disabled={busy} aria-busy={busy} onClick={() => void apply()}>{busy && <Spinner />}{busy ? c.working : label}</button>
      </div>
      {busy && <span className="sr-only" role="status">{c.working}</span>}
    </dialog>
  </details>;
}
