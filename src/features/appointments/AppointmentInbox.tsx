// Client inbox: date/provider/status filters, pagination and reusable appointment actions.
"use client";
import { useState } from "react";
import type { Physician } from "@/types/clinical";
import type { PracticeLocation } from "@/types/public";
import { PRACTICE } from "@/config/practice";
import { inboxSchema, type InboxData } from "@/features/clinical/contracts";
import { clinicalRequest } from "@/features/clinical/client";
import { CLINICAL_COPY as c } from "@/config/clinical";
import AppointmentCard from "@/features/appointments/AppointmentCard";
import AppointmentSectionHeading from "@/features/appointments/AppointmentSectionHeading";
import { APPOINTMENT_WORKSPACE as copy } from "@/config/appointment-workspace";
import { useToast } from "@/components/ui/ToastProvider";
import WorkspaceIcon from "@/features/auth/WorkspaceIcon";

const emptyFilters = { from: "", status: "", physicianId: "" };

export default function AppointmentInbox({ initial, providers, canManage, locations = PRACTICE.locations }: {
  locations?: PracticeLocation[]; initial: InboxData; providers: Physician[]; canManage: boolean;
}) {
  const [data, setData] = useState(initial); const [from, setFrom] = useState(""); const [status, setStatus] = useState("");
  const [physicianId, setPhysicianId] = useState(""); const [busy, setBusy] = useState(false); const notify = useToast();
  const [applied, setApplied] = useState(emptyFilters);
  const changed = from !== applied.from || status !== applied.status || physicianId !== applied.physicianId;
  async function load(page = data.page, filters = applied) {
    setBusy(true);
    try {
      const query = new URLSearchParams({ page: String(page), ...(filters.from ? { from: filters.from } : {}), ...(filters.status ? { status: filters.status } : {}), ...(filters.physicianId ? { physicianId: filters.physicianId } : {}) });
      const result = await clinicalRequest(`/emcrown-admin/appointments/api?${query}`, inboxSchema);
      if (result.ok) { setData(result.data); setApplied(filters); } else notify(c.error);
    } finally { setBusy(false); }
  }

  function clearFilters() {
    setFrom("");
    setStatus("");
    setPhysicianId("");
    void load(0, emptyFilters);
  }

  return (
    <section className="appointment-inbox" aria-busy={busy}>
      <div className="clinical-panel appointment-panel">
        <AppointmentSectionHeading title={copy.inboxTitle} description={copy.inboxIntro} icon="inbox">
          <button type="button" data-intent="secondary" className="appointment-with-icon" disabled={busy} onClick={() => void load()}>
            <WorkspaceIcon name="refresh" size={17} />{copy.refresh}
          </button>
        </AppointmentSectionHeading>
        <form className="appointment-filters" onSubmit={event => { event.preventDefault(); void load(0, { from, status, physicianId }); }}>
          <fieldset disabled={busy}>
            <div className="clinical-fields">
              <label className="clinical-field">
                <span className="appointment-with-icon"><WorkspaceIcon name="calendar" size={16} />{copy.from}</span>
                <input type="date" value={from} onChange={event => setFrom(event.target.value)} />
                <small>{copy.fromHelp}</small>
              </label>
              <label className="clinical-field">
                <span className="appointment-with-icon"><WorkspaceIcon name="physicians" size={16} />{c.provider}</span>
                <select value={physicianId} onChange={event => setPhysicianId(event.target.value)}>
                  <option value="">{copy.allPhysicians}</option>
                  {providers.map(provider => <option key={provider.id} value={provider.id}>{provider.fullName}</option>)}
                </select>
              </label>
              <label className="clinical-field">
                <span className="appointment-with-icon"><WorkspaceIcon name="filter" size={16} />{c.status}</span>
                <select value={status} onChange={event => setStatus(event.target.value)}>
                  <option value="">{copy.allStatuses}</option>
                  {(["requested", "confirmed", "cancelled", "completed", "no_show"] as const).map(value => (
                    <option key={value} value={value}>{c[value === "requested" ? "pending" : value]}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="clinical-actions">
              <button data-intent="secondary" type="button" onClick={clearFilters}>{copy.reset}</button>
              <button data-intent="primary" type="submit" className="appointment-with-icon">
                <WorkspaceIcon name="filter" size={17} />{busy ? c.working : c.filter}
              </button>
            </div>
          </fieldset>
        </form>
      </div>

      <div className="appointment-result-heading" role="status">
        <p>{changed ? copy.unsavedFilters : Object.values(applied).some(Boolean) ? copy.filtered : copy.unfiltered}</p>
        <span>{data.appointments.length} {copy.results}</span>
      </div>
      {data.appointments.length ? (
        <ul className="appointment-list" role="list">
          {data.appointments.map(appointment => (
            <AppointmentCard key={`${appointment.id}:${appointment.version}`} appointment={appointment} locations={locations}
              providers={providers} canManage={canManage} messages={data.messages.filter(message => message.appointmentId === appointment.id)}
              onSaved={() => load()} />
          ))}
        </ul>
      ) : (
        <div className="clinical-panel appointment-empty">
          <span className="appointment-icon-tile"><WorkspaceIcon name="inbox" /></span>
          <h3>{copy.emptyTitle}</h3><p>{copy.emptyHelp}</p>
        </div>
      )}
      {(data.page > 0 || data.hasMore) && <div className="clinical-actions appointment-pagination">
        <span>{copy.page} {data.page + 1}</span>
        <button data-intent="secondary" type="button" className="appointment-with-icon" disabled={busy || data.page === 0} onClick={() => void load(data.page - 1)}>
          <WorkspaceIcon name="arrowLeft" size={17} />{c.previous}
        </button>
        <button data-intent="secondary" type="button" className="appointment-with-icon" disabled={busy || !data.hasMore} onClick={() => void load(data.page + 1)}>
          {c.next}<WorkspaceIcon name="arrow" size={17} />
        </button>
      </div>}
    </section>
  );
}
