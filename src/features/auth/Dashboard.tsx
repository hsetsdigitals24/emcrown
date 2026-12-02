// Server component: permission-checked workspace and organisation-scoped activity log.
import ActivityLog from "@/features/activity/ActivityLog";
import ActivityPreview from "@/features/activity/ActivityPreview";
import "@/features/clinical/styles.css";
import "@/features/activity/styles.css";
import Link from "next/link";
import { connection } from "next/server";
import { authorisedRead } from "@/features/auth/authorize";
import { authConfigured } from "@/lib/auth-env";
import { AUTH_COPY, hasPermission } from "@/config/auth";
import NotificationCenter from "@/features/notifications/NotificationCenter";
import { listNotificationFeed } from "@/features/notifications/repository";
import WorkspaceOverview from "@/features/auth/WorkspaceOverview";
import WorkspaceSecurity from "@/features/auth/WorkspaceSecurity";
import { ADMIN_COPY } from "@/config/admin";
import WorkspacePage from "@/features/auth/WorkspacePage";
import { readWorkspaceHighlights } from "@/features/auth/overview-data";
export default async function Dashboard({ activity = false, security = false, activityQuery }: { activity?: boolean; security?: boolean; activityQuery?: Promise<Record<string, string | string[] | undefined>> }) {
  await connection();
  if (!authConfigured()) return <section className="admin-card"><h1>{AUTH_COPY.title}</h1><p>{AUTH_COPY.unavailable}</p></section>;
  const result = await authorisedRead(activity ? "audit:read" : "portal:read", activity ? await activityQuery ?? {} : {});
  if (!result.actor) return <section className="admin-card"><h1>{AUTH_COPY.denied}</h1><Link href="/emcrown-admin">{AUTH_COPY.home}</Link></section>;
  const { actor } = result;
  if (activity) return <WorkspacePage title={AUTH_COPY.audit}>{result.activity && <ActivityLog data={result.activity} />}</WorkspacePage>;
  if (security) return <div className="security-page">
    <WorkspacePage title={ADMIN_COPY.security}>
      <WorkspaceSecurity canManage={hasPermission(actor.role, "members:manage")} />
    </WorkspacePage>
  </div>;

  const canReadAppointments = hasPermission(actor.role, "appointments:read");
  const [notices, highlights] = await Promise.all([
    canReadAppointments ? listNotificationFeed({ page: 0 }) : null,
    readWorkspaceHighlights(),
  ]);
  return <WorkspaceOverview role={actor.role} highlights={highlights}>
    {canReadAppointments && <NotificationCenter initial={notices?.ok ? notices.data : null} compact />}
    {hasPermission(actor.role, "audit:read") && <ActivityPreview events={highlights?.activity} />}
  </WorkspaceOverview>;
}
