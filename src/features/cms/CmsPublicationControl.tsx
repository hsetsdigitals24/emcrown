// Client-only publishing controls for CMS members who cannot edit drafts.
"use client";
import { useRef, useState } from "react";
import { useConfirmation } from "@/components/ui/useConfirmation";
import { useToast } from "@/components/ui/ToastProvider";
import { CMS_COPY } from "@/config/cms/copy";
import { cmsRequest } from "@/features/cms/client-api";
import WorkspaceIcon from "@/features/auth/WorkspaceIcon";
import type { CmsSnapshot } from "@/types/cms";

export default function CmsPublicationControl({ snapshot, onChange }: {
  snapshot: CmsSnapshot; onChange: (snapshot: CmsSnapshot) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const inFlight = useRef(false);
  const notify = useToast();
  const { confirm, confirmation } = useConfirmation();
  const operation = snapshot.published && snapshot.path !== "/_site" ? "unpublish" : "publish";
  const label = operation === "publish" ? CMS_COPY.publish : CMS_COPY.unpublish;

  async function changePublication() {
    if (inFlight.current) return;
    const description = operation === "publish" ? CMS_COPY.publishConfirm : CMS_COPY.unpublishConfirm;
    const intent = operation === "publish" ? "success" : "danger";
    if (!await confirm({ title: label, description, label, intent })) return;

    inFlight.current = true;
    setBusy(true);
    setMessage("");
    try {
      const result = await cmsRequest(snapshot.path, {
        path: snapshot.path, operation, version: snapshot.version,
      });
      if (!result.ok) {
        const error = result.code === "conflict" ? CMS_COPY.conflict
          : result.code === "invalid" ? CMS_COPY.invalid
            : result.code === "denied" ? CMS_COPY.denied : CMS_COPY.error;
        setMessage(error);
        notify(error);
        return;
      }
      onChange(result.snapshot);
      const feedback = operation === "publish" ? CMS_COPY.published : CMS_COPY.unpublished;
      setMessage(feedback);
      notify(feedback, true);
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  return <>
    {confirmation}
    <div className="cms-readonly-publish">
      <p role="status">{message || (snapshot.published ? CMS_COPY.published : CMS_COPY.seed)}</p>
      <button type="button" data-intent={operation === "publish" ? "success" : "danger"}
        onClick={() => void changePublication()} disabled={busy}>
        <WorkspaceIcon name={operation === "publish" ? "upload" : "close"} size={17} />
        {busy ? CMS_COPY.busy : label}
      </button>
    </div>
  </>;
}
