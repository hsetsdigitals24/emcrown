// Client workspace: keep patient visits separate from editable physician availability.
"use client";
import { useState } from "react";
import type { Physician } from "@/types/clinical";
import type { InboxData } from "@/features/clinical/contracts";
import type { PracticeConfig } from "@/types/public";
import { PRACTICE } from "@/config/practice";
import { BOOKING_SETTINGS } from "@/config/booking";
import { APPOINTMENT_WORKSPACE as copy } from "@/config/appointment-workspace";
import AppointmentNotifications from "@/features/notifications/AppointmentNotifications";
import AppointmentInbox from "@/features/appointments/AppointmentInbox";
import ScheduleEditor, { type ScheduleRecord } from "@/features/appointments/ScheduleEditor";
import WorkspaceIcon from "@/features/auth/WorkspaceIcon";

const views = [
  { id: "inbox", title: copy.inboxTitle, icon: "inbox" },
  { id: "availability", title: copy.availability, icon: "calendar" },
  { id: "notifications", title: copy.delivery, icon: "mail" },
] as const;

export default function AppointmentWorkspace({ initial, providers, schedules, canManage, canSchedule, live, practice = PRACTICE, tracking = false }: {
  tracking?: boolean; practice?: PracticeConfig; initial: InboxData; providers: Physician[]; schedules: ScheduleRecord[]; canManage: boolean; canSchedule: boolean; live: boolean;
}) {
  const [view, setView] = useState<(typeof views)[number]["id"]>("inbox");
  return (
    <div className="appointment-workspace">
      <div className="appointment-booking-state" data-live={live} role="status">
        <div className="appointment-section-title">
          <span className="appointment-icon-tile"><WorkspaceIcon name={live ? "check" : "pause"} /></span>
          <div><strong>{live ? copy.live : copy.paused}</strong>{!live && <p>{copy.pausedHelp}</p>}</div>
        </div>
        <div className="appointment-zone appointment-with-icon">
          <WorkspaceIcon name="clock" size={18} />
          <span>{copy.zone}<strong>{BOOKING_SETTINGS.timeZone}</strong></span>
        </div>
      </div>
      <div className="appointment-task-switch" role="group" aria-label={copy.navigation}>
        {views.filter(item => canSchedule || item.id !== "availability").map(item => (
          <button type="button" key={item.id} aria-pressed={view === item.id} aria-controls={`appointment-${item.id}`}
            onClick={() => setView(item.id)} className="appointment-with-icon">
            <WorkspaceIcon name={item.icon} size={20} />{item.title}
          </button>
        ))}
      </div>
      <div id="appointment-inbox" hidden={view !== "inbox"}>
        <AppointmentInbox locations={practice.locations} initial={initial} providers={providers} canManage={canManage} />
      </div>
      {canSchedule && <div id="appointment-availability" hidden={view !== "availability"}>
        <ScheduleEditor locations={practice.locations} providers={providers} initial={schedules} />
      </div>}
      <div id="appointment-notifications" hidden={view !== "notifications"}>
        <AppointmentNotifications initial={initial} providers={providers} canManage={canSchedule} tracking={tracking} />
      </div>
    </div>
  );
}
