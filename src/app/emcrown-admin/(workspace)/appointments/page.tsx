// Server page: full MFA and permission precede every decrypted appointment projection.
import type { Metadata } from "next";
import { authorisedRead } from "@/features/auth/authorize";
import WorkspacePage from "@/features/auth/WorkspacePage";
import { CLINICAL_COPY as c } from "@/config/clinical";
import { hasPermission, permissionDetails } from "@/config/auth";
import { clinicalConfigured } from "@/features/clinical/encryption";
import { liveBookingConfigured } from "@/features/clinical/env";
import { listAppointments } from "@/features/appointments/repository";
import { listPhysicians } from "@/features/physicians/repository";
import { listSchedules } from "@/features/appointments/schedules";
import { emailEventsConfigured } from "@/features/notifications/env";
import { publishedPractice } from "@/features/clinical/practice";
import AppointmentWorkspace from "@/features/appointments/AppointmentWorkspace";
import "@/features/clinical/styles.css";
import "@/features/appointments/workspace.css";
import "@/features/appointments/cards.css";
import AccessDenied from "@/features/auth/AccessDenied";
import AccessRequestPanel from "@/features/auth/AccessRequestPanel";
import { accessRequestState } from "@/features/auth/access";
export const metadata: Metadata = { title: "Appointments | Emcrown workspace", description: "Private appointment management.", robots: { index: false, follow: false } };
export default async function Page() {
  const result = await authorisedRead("appointments:read");
  if (!result.actor) return <AccessDenied permission="appointments:read" />;
  const practice = await publishedPractice();
  const canManage = hasPermission(result.actor.role, "appointments:manage", result.actor.permissions);
  const canSchedule = hasPermission(result.actor.role, "physicians:manage", result.actor.permissions);
  const canViewProfiles = hasPermission(result.actor.role, "physicians:profile", result.actor.permissions);
  const [inbox, providers, schedules] = clinicalConfigured() ? await Promise.all([
    listAppointments({}),
    canViewProfiles ? listPhysicians() : Promise.resolve({ ok: true as const, data: [] }),
    canSchedule ? listSchedules() : Promise.resolve({ ok: true as const, data: [] }),
  ]) : [];
  const manageRequest = !canManage ? await accessRequestState("appointments:manage") : "none";
  return <div className="appointments-page"><WorkspacePage title={c.appointments}>
    {!canManage && <AccessRequestPanel permission="appointments:manage" status={manageRequest}
      label={permissionDetails("appointments:manage").label} description={permissionDetails("appointments:manage").description} />}
    {inbox?.ok && providers?.ok && schedules?.ok
      ? <AppointmentWorkspace tracking={emailEventsConfigured()} practice={practice} initial={inbox.data} providers={providers.data} schedules={schedules.data}
        canManage={canManage} canSchedule={canSchedule} live={liveBookingConfigured()} />
      : <p className="clinical-panel" role="status">{c.setup}</p>}
  </WorkspacePage></div>;
}
