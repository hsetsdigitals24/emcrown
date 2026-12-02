// Client-only CMS image controls: replace through the authenticated upload endpoint.
"use client";
import Image from "next/image";
import { useRef, useState } from "react";
import { z } from "zod";
import { useToast } from "@/components/ui/ToastProvider";
import { CMS_COPY as copy, CMS_POLICY } from "@/config/cms/copy";
import WorkspaceIcon from "@/features/auth/WorkspaceIcon";

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const uploadResponse = z.object({ url: z.string().regex(/^\/media\/cms\/[a-f0-9-]{36}\.webp$/i) });

export default function ImageField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const picker = useRef<HTMLInputElement>(null);
  const path = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const notify = useToast();

  async function upload(file?: File) {
    if (!file || busy) return;
    if (file.size > CMS_POLICY.maxImageBytes || !IMAGE_TYPES.includes(file.type)) {
      setError(copy.uploadError);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/emcrown-admin/cms/media", { method: "POST", body: file, headers: { "Content-Type": file.type } });
      const result = uploadResponse.safeParse(await response.json());
      if (!response.ok || !result.success) throw new Error("Image upload failed");
      onChange(result.data.url);
      notify(copy.imageSaved, true);
    } catch {
      setError(copy.uploadError);
      notify(copy.uploadError);
    } finally {
      setBusy(false);
    }
  }

  async function copyPath() {
    try {
      await navigator.clipboard.writeText(value);
      notify(copy.imagePathCopied, true);
    } catch {
      path.current?.focus();
      path.current?.select();
      notify(copy.imagePathSelected);
    }
  }

  return (
    <>
      <label><span>{label}</span><input ref={path} value={value} readOnly spellCheck={false} /></label>
      {value && <div className="cms-image-preview"><Image src={value} alt={copy.imageAlt} width={280} height={150} unoptimized /></div>}
      <div className="cms-image-actions">
        <button type="button" disabled={busy} onClick={() => picker.current?.click()}>
          <WorkspaceIcon name="upload" size={17} />{busy ? copy.busy : value ? copy.replaceImage : copy.upload}
        </button>
        {value && <button type="button" disabled={busy} onClick={() => void copyPath()}><WorkspaceIcon name="copy" size={17} />{copy.copyImagePath}</button>}
      </div>
      <input ref={picker} type="file" accept={IMAGE_TYPES.join(",")} disabled={busy} hidden
        onChange={event => {
          void upload(event.currentTarget.files?.[0]);
          event.currentTarget.value = "";
        }} />
      <p>{copy.imageHelp}</p>
      {error && <p role="alert">{error}</p>}
    </>
  );
}
