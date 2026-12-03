// Server component: readable visitor messages and native keyboard-accessible disclosures.
import WorkspaceIcon from "@/features/auth/WorkspaceIcon";
import { CONTACT_ADMIN_COPY as copy, CONTACT_INBOX_PATH } from "@/config/contact";
import { BOOKING_SETTINGS } from "@/config/booking";
import type { InboxMessage } from "@/types/contact";

const timestamp = new Intl.DateTimeFormat("en-US", {
  timeZone: BOOKING_SETTINGS.timeZone, year: "numeric", month: "short", day: "numeric",
  hour: "numeric", minute: "2-digit", timeZoneName: "short",
});

function ContactMessageCard({ entry }: { entry: InboxMessage }) {
  return <details className="workspace-panel contact-message">
    <summary>
      <span className="contact-inbox-icon"><WorkspaceIcon name="mail" /></span>
      <span className="contact-message-meta">
        <span className="contact-message-name">{entry.name}</span>
        <time dateTime={entry.receivedAt.toISOString()}>{timestamp.format(entry.receivedAt)}</time>
      </span>
      <span className="contact-message-toggle"><WorkspaceIcon name="chevronDown" size={18} /></span>
    </summary>
    <dl className="contact-message-content">
      <div><dt>{copy.sender}</dt><dd>{entry.email}</dd></div>
      <div><dt>{copy.message}</dt><dd className="contact-message-text">{entry.message}</dd></div>
    </dl>
  </details>;
}

export default function ContactInbox({ messages, page, older }: { messages: InboxMessage[]; page: number; older: boolean }) {
  return <>
    {messages.length ? <ul className="contact-inbox-list">
      {messages.map(entry => <li key={entry.id}><ContactMessageCard entry={entry} /></li>)}
    </ul> : <section className="workspace-panel contact-inbox-empty">
      <span className="contact-inbox-icon"><WorkspaceIcon name="inbox" /></span>
      <div><h2>{copy.empty}</h2><p>{copy.emptyBody}</p></div>
    </section>}
    {(page > 1 || older) && <nav className="contact-inbox-pagination" aria-label={copy.pager}>
      {page > 1 && <a className="contact-inbox-action" data-intent="secondary" href={`${CONTACT_INBOX_PATH}?page=${page - 1}`}>
        <WorkspaceIcon name="arrowLeft" size={17} />{copy.newer}
      </a>}
      {older && <a className="contact-inbox-action" data-intent="secondary" href={`${CONTACT_INBOX_PATH}?page=${page + 1}`}>
        {copy.older}<WorkspaceIcon name="arrow" size={17} />
      </a>}
    </nav>}
  </>;
}
