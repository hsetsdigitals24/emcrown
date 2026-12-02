// Server overview panel: a small summary of account events with timestamps in UTC.
import Link from "next/link";
import { OVERVIEW_COPY as copy } from "@/config/admin";
import WorkspaceIcon from "@/features/auth/WorkspaceIcon";
import { auditMessage } from "@/lib/audit-message";
import type { RecentActivity } from "@/features/activity/repository";

const stamp = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });

export default function ActivityPreview({ events }: { events?: RecentActivity }) {
  return (
    <section className="workspace-panel overview-activity" aria-labelledby="overview-activity-title">
      <h2 id="overview-activity-title">{copy.recentActivity}</h2>
      {events?.length ? <ul>{events.map(event => (
        <li key={event.id}>
          <p>{auditMessage(event.action, event.outcome)}</p>
          <time dateTime={event.createdAt.toISOString()}>{stamp.format(event.createdAt)} UTC</time>
        </li>
      ))}</ul> : <p>{events ? copy.emptyActivity : copy.unavailableActivity}</p>}
      <Link href="/emcrown-admin/activity" prefetch={false} className="workspace-text-link">
        {copy.activityLink}<WorkspaceIcon name="arrow" size={17} />
      </Link>
    </section>
  );
}
