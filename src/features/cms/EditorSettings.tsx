// Client settings: select sections, find fields and focus exact preview selections.
"use client";
import { Puck, createUsePuck } from "@puckeditor/core";
import { useEffect, useRef, useState } from "react";
import { fieldGroups, type CmsConfig } from "@/features/cms/puck-adapter";
import { humanize } from "@/features/cms/fields";
import { CMS_COPY } from "@/config/cms/copy";
import type { CmsDefinition } from "@/types/cms";
import WorkspaceIcon from "@/features/auth/WorkspaceIcon";
const useCmsPuck = createUsePuck<CmsConfig>();
export default function EditorSettings({ definition, selected, selectionCount, onSelect, busy }: {
  definition: CmsDefinition; selected: string; selectionCount: number; onSelect: (field: string) => void; busy: boolean;
}) {
  const dispatch = useCmsPuck(state => state.dispatch);
  const index = useCmsPuck(state => state.appState.ui.itemSelector?.index ?? 0);
  const [query, setQuery] = useState("");
  const ref = useRef<HTMLFieldSetElement>(null);
  const groups = fieldGroups(definition);
  const matches = query.trim() ? definition.fields.filter(field => field.label.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 20) : [];
  useEffect(() => {
    if (!selected) return;
    const frame = requestAnimationFrame(() => {
      const element = Array.from(ref.current?.querySelectorAll<HTMLElement>("[data-cms-input]") ?? []).find(item => item.dataset.cmsInput === selected);
      element?.scrollIntoView({ block: "center", behavior: "instant" });
      const control = element?.querySelector<HTMLElement>(".cms-image-actions button") ?? element?.querySelector<HTMLElement>("input,textarea");
      control?.focus({ preventScroll: true });
      ref.current?.querySelectorAll(".cms-field-selected").forEach(item => item.classList.remove("cms-field-selected"));
      element?.classList.add("cms-field-selected");
    });
    return () => cancelAnimationFrame(frame);
  }, [selected, index, selectionCount]);
  return (
    <fieldset ref={ref} disabled={busy} className="cms-settings-fields">
      <legend className="sr-only">{CMS_COPY.settings}</legend>
      <header className="cms-settings-header">
        <div className="cms-panel-title">
          <span className="cms-icon-tile"><WorkspaceIcon name="edit" /></span>
          <h2>{CMS_COPY.settings}</h2>
        </div>
        <label className="cms-control">
          {CMS_COPY.section}
          <select value={index} onChange={event => dispatch({ type: "setUi", ui: { itemSelector: { index: Number(event.target.value) } } })}>
            {groups.map((group, position) => <option key={group} value={position}>{humanize(group.replaceAll(".", " / "))}</option>)}
          </select>
        </label>
        <label className="cms-control">
          <span className="sr-only">{CMS_COPY.search}</span>
          <span className="cms-search-input">
            <WorkspaceIcon name="search" size={17} />
            <input type="search" value={query} placeholder={CMS_COPY.search} onChange={event => setQuery(event.target.value)} />
          </span>
        </label>
        {query.trim() && <div className="cms-search-results">
          {matches.length ? matches.map(field => (
            <button key={field.key} type="button" onClick={() => { setQuery(""); onSelect(field.key); }}>{field.label}</button>
          )) : <p role="status">{CMS_COPY.empty}</p>}
        </div>}
      </header>
      <div className="cms-current-fields"><Puck.Fields wrapFields={false} /></div>
    </fieldset>
  );
}
