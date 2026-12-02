// Client field: accessible plain-text editing and bounded raster-image replacement.
"use client";
import ImageField from "@/features/cms/ImageField";
import { CMS_POLICY } from "@/config/cms/copy";
import type { CmsField } from "@/types/cms";

export default function FieldInput({ field, value, onChange }: { field: CmsField; value: string; onChange: (value: string) => void }) {
  const label = field.label.split(" / ").slice(1).join(" / ") || field.label;
  return (
    <div className="cms-field" data-cms-input={field.key}>
      {field.media ? <ImageField label={label} value={value} onChange={onChange} /> :
        <label><span>{label}</span>
          {field.link ? <input value={value} onChange={event => onChange(event.target.value)} maxLength={CMS_POLICY.maxText} spellCheck={false} />
            : <textarea value={value} onChange={event => onChange(event.target.value)} rows={value.length > 160 ? 5 : 2} maxLength={CMS_POLICY.maxText} />}
        </label>}
    </div>
  );
}
