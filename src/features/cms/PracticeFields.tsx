// Form presentation: group the shared CMS location fields by how staff edit them.
import { useId, type ChangeEvent } from "react";
import { PRACTICE_EDITOR as copy, practiceFieldKey, type PracticeField } from "@/config/practice-editor";
import WorkspaceIcon, { type WorkspaceIconName } from "@/features/auth/WorkspaceIcon";
import type { CmsValues } from "@/types/cms";

export default function PracticeFields({ title, icon, fields, values, onChange }: {
  title: string;
  icon: WorkspaceIconName;
  fields: readonly PracticeField[];
  values: CmsValues;
  onChange: (field: PracticeField, value: string) => void;
}) {
  const id = useId();
  return (
    <section className="workspace-panel practice-field-card" aria-labelledby={id}>
      <div className="practice-card-heading">
        <span className="practice-card-icon"><WorkspaceIcon name={icon} /></span>
        <h2 id={id}>{title}</h2>
      </div>
      {fields.map(field => {
        const inputId = `${id}-${field}`;
        const required = field === "label" || field === "address";
        const hint = field === "mapLabel" ? copy.mapHelp : undefined;
        const control = {
          id: inputId,
          name: field,
          required,
          maxLength: 500,
          "aria-describedby": hint ? `${inputId}-help` : undefined,
          value: values[practiceFieldKey(field)] ?? "",
          onChange(event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
            const { currentTarget } = event;
            const { value } = currentTarget;
            if (required) currentTarget.setCustomValidity(value && !value.trim() ? copy.requiredText : "");
            onChange(field, value);
          },
        };
        return <div className="clinical-field practice-field" key={field}>
          <label htmlFor={inputId}>{copy.labels[field]}
            {!required && <span className="clinical-field-tag">{copy.optional}</span>}
          </label>
          {field === "address" || field === "mapLabel" ? <textarea rows={2} {...control} /> : <input {...control} />}
          {hint && <small id={`${inputId}-help`}>{hint}</small>}
        </div>;
      })}
    </section>
  );
}
