// Shared contact routes, form limits and staff inbox copy.
export const CONTACT_PATH = "/contact";
export const CONTACT_API_PATH = "/api/contact";
export const CONTACT_INBOX_PATH = "/emcrown-admin/contact";
export const CONTACT_LIMITS = { name: 120, email: 254, message: 2000, token: 2048, requestBytes: 24000 } as const;
export const CONTACT_POLICY = { perAddress: 12, global: 300, staffReads: 120, pageSize: 20, maxPage: 10000 } as const;

export const CONTACT_ADMIN_COPY = {
  title: "Contact Us",
  intro: "Review messages sent through the website contact form.",
  empty: "No messages yet",
  emptyBody: "New website enquiries will appear here.",
  unavailable: "The contact inbox is temporarily unavailable. Refresh the page to try again.",
  refresh: "Refresh inbox",
  newer: "Newer messages",
  older: "Older messages",
  pager: "Inbox pages",
  sender: "Reply email",
  message: "Message",
} as const;
