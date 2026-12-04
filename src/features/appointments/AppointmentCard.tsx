// Client appointment detail: explicit audited mutations and server-validated rebooking slots.
"use client";
import { useConfirmation } from "@/components/ui/useConfirmation";
import { useState } from "react";
import { z } from "zod";
import type { Appointment, AvailabilitySlot, Physician } from "@/types/clinical";
import { APPOINTMENT_WORKSPACE as copy } from "@/config/appointment-workspace";
import { CLINICAL_COPY as c } from "@/config/clinical";
import { BOOKING_SETTINGS } from "@/config/booking";
import type { PracticeLocation } from "@/types/public";
import { PRACTICE } from "@/config/practice";
import { practiceDate } from "@/features/booking/time";
import { clinicalRequest } from "@/features/clinical/client";
import { availabilitySchema } from "@/features/clinical/contracts";
import MessageStatusList from "@/features/notifications/MessageStatusList";
import type { NotificationMessage } from "@/features/notifications/contracts";
import { useToast } from "@/components/ui/ToastProvider";
import WorkspaceIcon from "@/features/auth/WorkspaceIcon";
import AppointmentSummary from "@/features/appointments/AppointmentSummary";
import AppointmentReference from "@/features/appointments/AppointmentReference";
import { slotLabel } from "@/features/appointments/visit-time";

export default function AppointmentCard({ appointment: a, providers, canManage, messages, onSaved, locations = PRACTICE.locations }: {
  locations?: PracticeLocation[]; appointment: Appointment; providers: Physician[]; canManage: boolean; messages: NotificationMessage[]; onSaved: () => Promise<void>;
}) {
  const { confirm, confirmation } = useConfirmation();
  const [busy, setBusy] = useState(false); const [rebooking, setRebooking] = useState(false);
  const [slots, setSlots] = useState<AvailabilitySlot[]>([]); const [selected, setSelected] = useState("");
  const [from, setFrom] = useState(practiceDate(new Date().toISOString(), BOOKING_SETTINGS.timeZone)); const notify = useToast();
  async function loadSlots() {
    setBusy(true);
    try {
      const result = await clinicalRequest(`/emcrown-admin/appointments/availability?from=${from}&exceptId=${a.id}`, availabilitySchema);
      if (result.ok) { setSlots(result.data); setSelected(""); setRebooking(true); } else notify(c.error);
    } finally { setBusy(false); }
  }
  async function mutate(operation: "confirm" | "cancel" | "complete" | "no_show" | "rebook") {
    if (busy) return;
    const slot = slots.find((_, index) => String(index) === selected);
    setBusy(true);
    try {
      if (operation === "cancel" && !await confirm({ title: c.cancelVisit, description: c.confirmCancel, label: c.cancelVisit, intent: "danger" })) return;
      const result = await clinicalRequest("/emcrown-admin/appointments/api", z.null(), { id: a.id, version: a.version, operation,
        ...(operation === "rebook" && slot ? { slot: { physicianId: slot.physicianId, locationId: slot.locationId, typeId: slot.typeId, startUtc: slot.startUtc } } : {}) });
      if (!result.ok) { notify(result.code === "conflict" ? c.conflict : c.error); return; }
      notify(c.appointmentSaved, true); await onSaved(); setRebooking(false);
    } finally { setBusy(false); }
  }
  const finished = ["completed", "no_show"].includes(a.status);
  const cancelled = a.status === "cancelled";
  const provider = providers.find(item => item.id === a.physicianId)?.fullName;
  const visitType = BOOKING_SETTINGS.types.find(type => type.id === a.typeId)?.label;
  const location = locations.find(item => item.id === a.locationId)?.label;

  return (
    <li className="appointment-card">
      <AppointmentSummary appointment={a} provider={provider} visitType={visitType} location={location} />
      <AppointmentReference id={a.id} />
      <details className="appointment-card-details">
        <summary>
          <span className="appointment-with-icon"><WorkspaceIcon name="fileText" size={18} />{c.review}</span>
          <span className="appointment-chevron"><WorkspaceIcon name="chevronDown" size={18} /></span>
        </summary>
        <dl className="clinical-details">
          {[[c.birth, a.patient.dateOfBirth], [c.contact, `${a.patient.email}\n${a.patient.phone}`], [c.reason, a.patient.reason],
            [c.consent, `${c.email}: ${a.patient.emailConsent ? "✓" : "—"} · SMS: ${a.patient.smsConsent ? "✓" : "—"}`]].map(([label, value]) => (
            <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
          ))}
        </dl>
        <h4 className="appointment-with-icon"><WorkspaceIcon name="mail" size={17} />{c.notifications}</h4>
        <MessageStatusList messages={messages} />
      </details>
      {canManage && !finished && (
        <fieldset className="appointment-card-actions" disabled={busy}>
          <div className="clinical-actions">
            {a.status === "requested" && (
              <button type="button" data-intent="success" className="appointment-with-icon" onClick={() => void mutate("confirm")}>
                <WorkspaceIcon name="check" size={17} />{c.confirm}
              </button>
            )}
            <button type="button" data-intent="primary" className="appointment-with-icon" onClick={() => void loadSlots()}>
              <WorkspaceIcon name="clock" size={17} />{copy.reschedule}
            </button>
            {!cancelled && new Date(a.endUtc) <= new Date() && <>
              <button type="button" data-intent="success" className="appointment-with-icon" onClick={() => void mutate("complete")}>
                <WorkspaceIcon name="check" size={17} />{copy.complete}
              </button>
              <button type="button" data-intent="caution" className="appointment-with-icon" onClick={() => void mutate("no_show")}>
                <WorkspaceIcon name="alert" size={17} />{copy.missed}
              </button>
            </>}
            {!cancelled && (
              <button type="button" data-intent="danger" className="appointment-with-icon appointment-cancel" onClick={() => void mutate("cancel")}>
                <WorkspaceIcon name="close" size={16} />{c.cancelVisit}
              </button>
            )}
          </div>
          {rebooking && (
            <div className="appointment-reschedule">
              <h4 className="appointment-with-icon"><WorkspaceIcon name="calendar" size={18} />{copy.reschedule}</h4>
              <div className="clinical-fields">
                <label className="clinical-field">{c.date}<input type="date" value={from} onChange={event => setFrom(event.target.value)} /></label>
                <label className="clinical-field">{c.start}<select value={selected} onChange={event => setSelected(event.target.value)}>
                  <option value="">{c.select}</option>
                  {slots.map((slot, index) => (
                    <option key={index} value={index}>{slotLabel(slot, providers)} · {slot.typeId} · {slot.locationId}</option>
                  ))}
                </select></label>
              </div>
              {!slots.length && <p>{c.noResults}</p>}
              <div className="clinical-actions">
                <button type="button" data-intent="secondary" className="appointment-with-icon" onClick={() => void loadSlots()}>
                  <WorkspaceIcon name="refresh" size={17} />{c.refresh}
                </button>
                <button type="button" data-intent="secondary" onClick={() => setRebooking(false)}>{copy.closeReschedule}</button>
                <button type="button" data-intent="success" className="appointment-with-icon" disabled={!selected} onClick={() => void mutate("rebook")}>
                  <WorkspaceIcon name="check" size={17} />{copy.reschedule}
                </button>
              </div>
            </div>
          )}
        </fieldset>
      )}
      {confirmation}
    </li>
  );
}
