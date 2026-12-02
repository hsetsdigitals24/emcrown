// Client management: review current inbox messages and privately manage physician email preferences.
"use client";
import { useState } from "react";
import type { Physician } from "@/types/clinical";
import { inboxSchema, type InboxData } from "@/features/clinical/contracts";
import { clinicalRequest } from "@/features/clinical/client";
import { NOTIFICATION_COPY as copy } from "@/config/notifications";
import { notificationNeedsAttention } from "@/features/notifications/status";
import MessageStatusList from "@/features/notifications/MessageStatusList";
import PhysicianAlertSettings from "@/features/notifications/PhysicianAlertSettings";
import { slotLabel } from "@/features/appointments/visit-time";
import AppointmentSectionHeading from "@/features/appointments/AppointmentSectionHeading";
import WorkspaceIcon from "@/features/auth/WorkspaceIcon";
export default function AppointmentNotifications({ initial, providers, canManage, tracking }: { initial: InboxData; providers: Physician[]; canManage: boolean; tracking: boolean }) {
  const [data, setData] = useState(initial); const [audience, setAudience] = useState("all");
  const [busy, setBusy] = useState(false); const [error, setError] = useState(false);
  const messages = data.messages.filter(message => audience === "all" || message.channel === audience);
  async function refresh(page = data.page) {
    setBusy(true);
    const result = await clinicalRequest(`/emcrown-admin/appointments/api?page=${page}`, inboxSchema);
    setBusy(false); setError(!result.ok); if (result.ok) setData(result.data);
  }
  const totals = [
    { label: copy.counts, count: messages.length, icon: "mail" },
    { label: copy.failedCount, count: messages.filter(notificationNeedsAttention).length, icon: "alert" },
    { label: copy.deliveryCount, count: tracking ? messages.filter(message => message.deliveryStatus === "delivered").length : "—", icon: "check" },
    { label: copy.queuedCount, count: messages.filter(message => message.state === "queued").length, icon: "clock" },
  ] as const;
  return <div className="clinical-layout"><section className="clinical-panel appointment-panel" aria-busy={busy}>
    <AppointmentSectionHeading title={copy.management} description={copy.managementHelp} icon="mail">
      <button type="button" data-intent="secondary" className="appointment-with-icon" disabled={busy} onClick={() => void refresh()}><WorkspaceIcon name="refresh" size={17} />{copy.refresh}</button>
    </AppointmentSectionHeading>
    <p className="notification-tracking appointment-with-icon"><WorkspaceIcon name={tracking ? "shield" : "alert"} size={19} />{tracking ? copy.deliveryHelp : copy.trackingOff}</p>
    <p>{copy.scope}</p>
    {error && <p role="alert" className="clinical-error">{copy.error}</p>}
    <dl className="notification-totals">{totals.map(({ label, count, icon }) => (
      <div key={label}><dt className="appointment-with-icon"><WorkspaceIcon name={icon} size={17} />{label}</dt><dd>{count}</dd></div>
    ))}</dl>
    <label className="clinical-field"><span className="appointment-with-icon"><WorkspaceIcon name="filter" size={17} />{copy.filter}</span><select value={audience} onChange={event => setAudience(event.target.value)}>
      {[["all", copy.all], ["email", copy.patient], ["physician", copy.physician], ["staff", copy.staff], ["sms", copy.sms]].map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
    {!messages.length && <p>{copy.noMessages}</p>}
    {data.appointments.filter(appointment => messages.some(message => message.appointmentId === appointment.id)).map(appointment => <details key={appointment.id} className="notification-appointment" open>
      <summary><span className="notification-appointment-summary"><strong>{appointment.patient.name}</strong><span className="appointment-with-icon"><WorkspaceIcon name="clock" size={16} />{slotLabel(appointment, providers)}</span></span><WorkspaceIcon name="chevronDown" size={18} /></summary>
      <MessageStatusList messages={messages.filter(message => message.appointmentId === appointment.id)} />
    </details>)}
    <div className="clinical-actions appointment-pagination"><span>{copy.page} {data.page + 1}</span>
      <button data-intent="secondary" type="button" className="appointment-with-icon" disabled={busy || data.page === 0} onClick={() => void refresh(data.page - 1)}><WorkspaceIcon name="arrowLeft" size={17} />{copy.previous}</button>
      <button data-intent="secondary" type="button" className="appointment-with-icon" disabled={busy || !data.hasMore} onClick={() => void refresh(data.page + 1)}>{copy.next}<WorkspaceIcon name="arrow" size={17} /></button>
    </div>
    </section>{canManage && <PhysicianAlertSettings providers={providers} />}</div>;
}
