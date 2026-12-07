// Server route: authorize and audit every inbox read before rendering staff messages.
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import WorkspacePage from "@/features/auth/WorkspacePage";
import WorkspaceIcon from "@/features/auth/WorkspaceIcon";
import { readContactInbox } from "@/features/contact/repository";
import ContactInbox from "@/features/contact/ContactInbox";
import { CONTACT_ADMIN_COPY as copy, CONTACT_INBOX_PATH } from "@/config/contact";
import "@/features/contact/inbox.css";
import AccessDenied from "@/features/auth/AccessDenied";

export const metadata: Metadata = {
  title: `${copy.title} | Emcrown workspace`, description: copy.intro, robots: { index: false, follow: false },
};

export default async function Page({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const { page } = await searchParams;
  const inbox = await readContactInbox(page).catch(() => {
    console.error("Contact inbox could not be read.");
    return { status: "unavailable" } as const;
  });
  if (inbox.status === "denied") return <AccessDenied permission="contact:read" />;
  if (inbox.status === "invalid") redirect(CONTACT_INBOX_PATH);
  return <div className="contact-inbox">
    <WorkspacePage title={copy.title} action={
      <a className="contact-inbox-action" data-intent="secondary" href={CONTACT_INBOX_PATH}>
        <WorkspaceIcon name="refresh" size={17} />{copy.refresh}
      </a>
    }>
      <p className="workspace-activity-intro">{copy.intro}</p>
      {inbox.status === "ok" ? <ContactInbox {...inbox} /> : <div className="workspace-panel" role="status"><p>{copy.unavailable}</p></div>}
    </WorkspacePage>
  </div>;
}
