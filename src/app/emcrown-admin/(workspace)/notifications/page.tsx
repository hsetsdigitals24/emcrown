// Server page: authenticated notification feed, with no patient data in notification text.
import type { Metadata } from "next";
import { authorisedRead } from "@/features/auth/authorize";
import WorkspacePage from "@/features/auth/WorkspacePage";
import { NOTIFICATION_COPY as copy } from "@/config/notifications";
import { listNotificationFeed } from "@/features/notifications/repository";
import NotificationCenter from "@/features/notifications/NotificationCenter";
import AccessDenied from "@/features/auth/AccessDenied";
export const metadata: Metadata = { title: "Notifications | Emcrown", robots: { index: false, follow: false } };
export default async function NotificationsPage() {
  const result = await authorisedRead("notifications:read");
  if (!result.actor) return <AccessDenied permission="notifications:read" />;
  const feed = await listNotificationFeed({ page: 0 });
  return <WorkspacePage title={copy.title}><p className="workspace-activity-intro">{copy.intro}</p><NotificationCenter initial={feed.ok ? feed.data : null} /></WorkspacePage>;
}
