// Shared presentation: preview the fields patients use to plan a visit.
import { PRACTICE_EDITOR as copy, VISIT_FIELDS, practiceFieldKey } from "@/config/practice-editor";
import WorkspaceIcon from "@/features/auth/WorkspaceIcon";
import type { CmsValues } from "@/types/cms";

export default function PracticePreview({ values }: { values: CmsValues }) {
  const name = values[practiceFieldKey("label")]?.trim();
  const address = values[practiceFieldKey("address")]?.trim();
  const details = VISIT_FIELDS.map(field => ({ field, value: values[practiceFieldKey(field)]?.trim() })).filter(item => item.value);

  return (
    <section className="workspace-panel practice-preview" aria-labelledby="practice-preview-heading">
      <h2 id="practice-preview-heading">{copy.preview}</h2>
      <p>{copy.previewHelp}</p>
      <div className="practice-preview-location">
        <WorkspaceIcon name="location" size={24} />
        <div>
          <h3>{name || copy.emptyName}</h3>
          <p>{address || copy.emptyAddress}</p>
        </div>
      </div>
      {details.length > 0 && <dl className="practice-preview-details">
        {details.map(({ field, value }) => <div key={field}>
          <dt>{copy.labels[field]}</dt><dd>{value}</dd>
        </div>)}
      </dl>}
    </section>
  );
}
