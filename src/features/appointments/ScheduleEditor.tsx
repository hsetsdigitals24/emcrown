// Client availability workspace: browse saved hours and explicitly open a guided editor.
"use client";
import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { BOOKING_SETTINGS } from "@/config/booking";
import type { PracticeLocation } from "@/types/public";
import { PRACTICE } from "@/config/practice";
import { CLINICAL_COPY as c, CLINICAL_SCHEDULE_DEFAULTS } from "@/config/clinical";
import { APPOINTMENT_WORKSPACE as copy } from "@/config/appointment-workspace";
import { clinicalRequest } from "@/features/clinical/client";
import { scheduleSchema } from "@/features/clinical/validation";
import type { Physician, ProviderSchedule } from "@/types/clinical";
import { useUnsavedChanges } from "@/features/cms/useUnsavedChanges";
import { useToast } from "@/components/ui/ToastProvider";
import ScheduleFields from "@/features/appointments/ScheduleFields";
import ScheduleClosures from "@/features/appointments/ScheduleClosures";
import AppointmentSectionHeading from "@/features/appointments/AppointmentSectionHeading";
import WorkspaceIcon from "@/features/auth/WorkspaceIcon";
export type ScheduleRecord = { id: string; version: number; definition: ProviderSchedule };
const responseSchema = z.array(z.object({ id: z.uuid(), version: z.number(), definition: scheduleSchema }));
export default function ScheduleEditor({ providers, initial, locations = PRACTICE.locations }: { locations?: PracticeLocation[]; providers: Physician[]; initial: ScheduleRecord[] }) {
  const [rows, setRows] = useState(initial);
  const [selected, setSelected] = useState<ScheduleRecord>();
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const notify = useToast();
  const heading = useRef<HTMLHeadingElement>(null);
  const errorMessage = useRef<HTMLParagraphElement>(null);
  const empty: ProviderSchedule = { physicianId: providers[0]?.id ?? "", locationId: BOOKING_SETTINGS.defaultLocationId, typeId: BOOKING_SETTINGS.types[0].id,
    ...CLINICAL_SCHEDULE_DEFAULTS, durationMinutes: BOOKING_SETTINGS.types[0].durationMinutes,
    leadHours: BOOKING_SETTINGS.types[0].leadHours, blockedDates: [], blockedTimes: [], enabled: true };
  const [definition, setDefinition] = useState(empty);
  const dirty = pending || JSON.stringify(definition) !== JSON.stringify(selected?.definition ?? empty);
  useUnsavedChanges(editing && dirty, copy.discard);
  useEffect(() => { if (editing) heading.current?.focus(); }, [editing, selected]);
  useEffect(() => { if (error) errorMessage.current?.focus(); }, [error]);
  function updateDefinition(value: ProviderSchedule) { setDefinition(value); setError(""); }
  function select(row?: ScheduleRecord) {
    if (editing && dirty && !window.confirm(copy.discard)) return;
    setSelected(row); setDefinition(row?.definition ?? empty); setEditing(true); setPending(false); setError("");
  }
  function close() {
    if (dirty && !window.confirm(copy.discard)) return;
    setEditing(false); setPending(false); setError("");
  }
  async function refresh() {
    const fresh = await clinicalRequest("/emcrown-admin/appointments/schedules", responseSchema);
    if (fresh.ok) setRows(fresh.data);
    return fresh.ok;
  }
  async function submit() {
    if (busy) return;
    if (pending) { setError(copy.pendingTimeOff); return; }
    const parsed = scheduleSchema.safeParse(definition);
    if (!parsed.success) { setError(copy.invalid); return; }
    setBusy(true); setError("");
    try {
      const result = await clinicalRequest("/emcrown-admin/appointments/schedules", z.null(), { id: selected?.id, version: selected?.version ?? 0, definition: parsed.data });
      if (!result.ok) { setError(result.code === "conflict" ? c.conflict : c.error); return; }
      // A successful write must never leave the same create form available for a duplicate retry.
      setEditing(false); setPending(false);
      notify(await refresh() ? c.scheduleSaved : copy.savedRefresh, true);
    } finally { setBusy(false); }
  }

  async function reload() {
    setBusy(true);
    try { if (!await refresh()) notify(c.error); } finally { setBusy(false); }
  }

  if (editing) return (
    <section className="clinical-panel appointment-panel schedule-workspace">
      <form noValidate onSubmit={event => { event.preventDefault(); void submit(); }}>
        <header className="schedule-editor-heading">
          <div>
            <button type="button" className="schedule-back" data-intent="secondary" aria-label={copy.close} title={copy.close} disabled={busy} onClick={close}>
              <WorkspaceIcon name="arrowLeft" size={21} />
            </button>
            <h2 ref={heading} tabIndex={-1}>{selected ? copy.editTitle : copy.createTitle}</h2>
          </div>
          <button data-intent="primary" type="submit" className="appointment-with-icon" disabled={busy || !providers.length}>
            <WorkspaceIcon name="check" size={17} />{busy ? c.working : copy.save}
          </button>
        </header>
        <fieldset disabled={busy || !providers.length}>
          {error && <p ref={errorMessage} tabIndex={-1} className="clinical-error" role="alert">{error}</p>}
          <ScheduleFields locations={locations} value={definition} onChange={updateDefinition} providers={providers} editing={Boolean(selected)} />
          <ScheduleClosures key={selected?.id ?? "new"} value={definition} onChange={updateDefinition} onPendingChange={setPending} />
          <div className="clinical-setting">
            <label className="clinical-check">
              <input type="checkbox" checked={definition.enabled} onChange={event => updateDefinition({ ...definition, enabled: event.target.checked })} />
              <strong>{copy.active}</strong>
            </label>
            <small>{copy.activeHelp}</small>
          </div>
        </fieldset>
      </form>
    </section>
  );

  return (
    <section className="clinical-panel appointment-panel schedule-workspace">
      <AppointmentSectionHeading title={copy.availabilityTitle} description={copy.availabilityIntro} icon="calendar">
        {providers.length > 0 && <button type="button" data-intent="primary" className="appointment-with-icon" disabled={busy} onClick={() => select()}>
          <WorkspaceIcon name="plus" size={19} />{copy.add}
        </button>}
      </AppointmentSectionHeading>
      {(!providers.length || !rows.length) && <div className="appointment-empty">
        <span className="appointment-icon-tile"><WorkspaceIcon name={providers.length ? "calendar" : "physicians"} /></span>
        {providers.length > 0 && <h3>{copy.emptySchedule}</h3>}
        <p>{providers.length ? copy.emptyScheduleHelp : copy.noProviders}</p>
      </div>}
      <ul className="schedule-list" role="list">{rows.map(row => {
        const name = providers.find(provider => provider.id === row.definition.physicianId)?.fullName;
        const day = c.weekDays[row.definition.weekday];
        const visit = BOOKING_SETTINGS.types.find(type => type.id === row.definition.typeId)?.label ?? row.definition.typeId;
        const location = locations.find(item => item.id === row.definition.locationId)?.label;
        return (
          <li key={row.id}>
            <div className="schedule-row-info">
              <span className="appointment-icon-tile"><WorkspaceIcon name="clock" /></span>
              <div>
                <h3>{name}</h3><p className="schedule-hours">{day} · {row.definition.opens}–{row.definition.closes}</p>
                <p>{[visit, location].filter(Boolean).join(" · ")}</p>
                <small>{copy.exclusions}: {row.definition.blockedDates.length + row.definition.blockedTimes.length}</small>
              </div>
            </div>
            <div className="schedule-row-actions">
              <span className={`schedule-state ${row.definition.enabled ? "is-enabled" : ""}`}>
                <WorkspaceIcon name={row.definition.enabled ? "check" : "pause"} size={15} />{row.definition.enabled ? copy.enabled : copy.disabled}
              </span>
              <button type="button" data-intent="primary" className="appointment-with-icon" disabled={busy} onClick={() => select(row)}>
                <WorkspaceIcon name="edit" size={17} />{copy.edit}<span className="sr-only"> · {name} · {day} · {row.definition.opens}</span>
              </button>
            </div>
          </li>
        );
      })}</ul>
      <div className="clinical-actions schedule-actions">
        <button type="button" data-intent="secondary" className="appointment-with-icon" disabled={busy} onClick={() => void reload()}>
          <WorkspaceIcon name="refresh" size={17} />{copy.refreshSchedules}
        </button>
      </div>
      <p className="clinical-save-help">{copy.nextStep}</p>
    </section>
  );
}
