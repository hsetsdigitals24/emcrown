// Client disclosure for device presets and exact preview width.
"use client";
import { useRef, useState } from "react";
import { CMS_COPY } from "@/config/cms/copy";
import { PREVIEW_WIDTH, clampPreviewWidth } from "@/config/cms/viewport";
import WorkspaceIcon from "@/features/auth/WorkspaceIcon";
export default function PreviewControls({ width, available, scale, onChange }: {
  width: number | null; available: number; scale: number; onChange: (width: number | null) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const trigger = useRef<HTMLElement>(null);
  const actualWidth = width ?? Math.max(PREVIEW_WIDTH.min, Math.floor(available));
  const presets = [
    { label: CMS_COPY.responsive, value: null, icon: "fit" },
    { label: CMS_COPY.mobile, value: PREVIEW_WIDTH.mobile, icon: "phone" },
    { label: CMS_COPY.tablet, value: PREVIEW_WIDTH.tablet, icon: "tablet" },
    { label: CMS_COPY.desktop, value: PREVIEW_WIDTH.desktop, icon: "desktop" },
  ] as const;
  function commit() {
    if (draft !== null && draft.trim()) onChange(clampPreviewWidth(Number(draft)));
    setDraft(null);
  }
  return (
    <details className="cms-preview-size"
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false; }}
      onKeyDown={event => {
        if (event.key !== "Escape" || !event.currentTarget.open) return;
        event.currentTarget.open = false;
        trigger.current?.focus();
      }}>
      <summary ref={trigger} className="cms-size-toggle" aria-label={CMS_COPY.previewSize} title={CMS_COPY.previewSize}>
        <WorkspaceIcon name="sliders" size={18} /><span>{CMS_COPY.previewSize}</span>
      </summary>
      <div className="cms-size-panel">
        <div className="cms-device-presets" role="group" aria-label={CMS_COPY.devices}>
          {presets.map(preset => (
            <button key={preset.label} type="button" title={preset.label} aria-label={preset.label}
              aria-pressed={width === preset.value} onClick={() => onChange(preset.value)}>
              <WorkspaceIcon name={preset.icon} size={18} /><span>{preset.label}</span>
            </button>
          ))}
        </div>
        <div className="cms-width-controls">
          <label>{CMS_COPY.width}<input type="number" inputMode="numeric" min={PREVIEW_WIDTH.min} max={PREVIEW_WIDTH.max}
            step={1} value={draft ?? actualWidth} onChange={event => setDraft(event.target.value)} onBlur={commit}
            onKeyDown={event => {
              if (event.key === "Enter") trigger.current?.focus();
              if (event.key === "Escape" && draft !== null) { event.stopPropagation(); setDraft(null); }
            }} /></label>
          <input type="range" aria-label={CMS_COPY.resize} min={PREVIEW_WIDTH.min} max={PREVIEW_WIDTH.max} step={1}
            value={clampPreviewWidth(actualWidth)} onChange={event => onChange(Number(event.target.value))} />
          <output aria-label={CMS_COPY.scaled}>{Math.round(scale * 100)}%</output>
        </div>
      </div>
    </details>
  );
}
