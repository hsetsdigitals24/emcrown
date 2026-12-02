// Shared presentation for a visit's time, status and summary fields.
import type { Appointment, VisitStatus } from "@/types/clinical";
import { CLINICAL_COPY as c } from "@/config/clinical";
import WorkspaceIcon, { type WorkspaceIconName } from "@/features/auth/WorkspaceIcon";
import { appointmentTime } from "@/features/appointments/visit-time";

const statusIcons: Record<VisitStatus, WorkspaceIconName> = {
  requested: "clock", confirmed: "check", completed: "check", cancelled: "close", no_show: "alert",
};

export default function AppointmentSummary({ appointment, provider, visitType, location }: {
  appointment: Appointment;
  provider?: string;
  visitType?: string;
  location?: string;
}) {
  const { day, time } = appointmentTime(appointment.startUtc);
  const { status } = appointment;
  return (
    <div className="appointment-card-overview">
      <time className="appointment-card-date" dateTime={appointment.startUtc}>
        <WorkspaceIcon name="calendar" size={20} />
        <strong>{time}</strong><span>{day}</span>
      </time>
      <div className="appointment-card-info">
        <div className="appointment-card-heading">
          <h3>{appointment.patient.name}</h3>
          <span className="schedule-state" data-status={status}>
            <WorkspaceIcon name={statusIcons[status]} size={15} />{c[status === "requested" ? "pending" : status]}
          </span>
        </div>
        <div className="appointment-card-meta">
          {provider && <span className="appointment-with-icon"><WorkspaceIcon name="physicians" size={17} />{provider}</span>}
          {visitType && <span className="appointment-with-icon"><WorkspaceIcon name="fileText" size={17} />{visitType}</span>}
          {location && <span className="appointment-with-icon"><WorkspaceIcon name="location" size={17} />{location}</span>}
        </div>
      </div>
    </div>
  );
}
