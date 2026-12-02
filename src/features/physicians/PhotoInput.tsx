// Client photo picker: reuse authenticated image uploads or store a validated image link.
"use client";
import Image from "next/image";
import { useId, useRef, useState } from "react";
import FeatureIcon from "@/components/home/FeatureIcon";
import { PHYSICIAN_FORM as copy } from "@/config/clinical-form";
import { CMS_POLICY } from "@/config/cms/copy";
import { useToast } from "@/components/ui/ToastProvider";
export default function PhotoInput({ value, onChange, onBusy }: { value: string; onChange: (value: string) => void; onBusy: (busy: boolean) => void }) {
  const picker = useRef<HTMLInputElement>(null);
  const linkId = useId();
  const [showLink, setShowLink] = useState(value.startsWith("https:"));
  const [busy, setBusy] = useState(false); const [error, setError] = useState(""); const [failed, setFailed] = useState("");
  const notify = useToast();
  async function upload(file?: File) {
    if (!file) return;
    if (file.size > CMS_POLICY.maxImageBytes || !["image/jpeg", "image/png", "image/webp"].includes(file.type)) { setError(copy.photoHelp); return; }
    setBusy(true); onBusy(true); setError("");
    try {
      const response = await fetch("/emcrown-admin/cms/media", { method: "POST", body: file, headers: { "Content-Type": file.type } });
      const data: unknown = await response.json();
      if (!response.ok || !data || typeof data !== "object" || !("url" in data) || typeof data.url !== "string") throw new Error();
      onChange(data.url); setShowLink(false); notify(copy.uploadDone, true);
    } catch { setError(copy.uploadError); notify(copy.uploadError); }
    finally { setBusy(false); onBusy(false); }
  }
  const preview = /^\/media\/[\w/.-]+$/.test(value) || /^https:\/\/[^\s]+$/.test(value);
  return (
    <div className="physician-photo">
      <div className="physician-photo-preview">
        {preview && failed !== value ? (
          <Image src={value} alt={copy.photoAlt} width={144} height={144} unoptimized referrerPolicy="no-referrer"
            onError={() => setFailed(value)} />
        ) : (
          <div className="physician-photo-placeholder">
            <FeatureIcon kind="person" />
            <span>{value && failed === value ? copy.photoUnavailable : copy.photoEmpty}</span>
          </div>
        )}
      </div>
      <div className="physician-photo-controls">
        <h3>{copy.photo}</h3>
        <p>{copy.photoHelp}</p>
        <input ref={picker} type="file" hidden accept="image/jpeg,image/png,image/webp" disabled={busy}
          onChange={event => { void upload(event.target.files?.[0]); event.target.value = ""; }} />
        <div className="physician-photo-actions">
          <button type="button" data-intent="primary" disabled={busy} onClick={() => picker.current?.click()}>
            {value ? copy.replacePhoto : copy.upload}
          </button>
          <button type="button" data-intent="secondary" aria-expanded={showLink} aria-controls={linkId} disabled={busy}
            onClick={() => setShowLink(open => !open)}>{copy.link}</button>
          {value && <button type="button" data-intent="danger" className="physician-photo-remove" disabled={busy}
            onClick={() => { onChange(""); setError(""); }}>{copy.remove}</button>}
        </div>
        <div id={linkId} hidden={!showLink}>
          <label className="clinical-field">
            <span>{copy.link}</span>
            <input type="text" value={value} placeholder={copy.placeholders.photo} maxLength={2048} spellCheck={false}
              onChange={event => onChange(event.target.value.trim())} />
            <small>{copy.linkHelp}</small>
          </label>
        </div>
        {busy && <p role="status">{copy.uploading}</p>}
        {(error || (value && failed === value)) && <p className="clinical-error" role="alert">{error || copy.imageError}</p>}
      </div>
    </div>
  );
}
