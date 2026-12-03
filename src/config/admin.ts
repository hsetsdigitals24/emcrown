// Shared configuration: editable workspace navigation and dashboard text.
import { hasPermission } from "@/config/auth";
import { CONTACT_ADMIN_COPY, CONTACT_INBOX_PATH } from "@/config/contact";
import type { WorkspaceIconName } from "@/features/auth/WorkspaceIcon";
import type { AdminRole, Permission } from "@/types/auth";

export const ADMIN_COPY = {
  dismissConfirmation: "Go back",
  loadingPage: "Loading workspace page…",
  hideSidebar: "Collapse sidebar", showSidebar: "Expand sidebar",
  breadcrumb: "Workspace breadcrumb", workspace: "Practice workspace", overview: "Overview", activity: "Activity log",
  security: "Security & access", navigation: "Workspace navigation", menu: "Menu", closeMenu: "Close navigation",
  welcome: "A clearer view of your practice.", intro: "Your secure home for organisation access and system activity.",
  signedIn: "Signed in securely", protected: "Multi-factor authentication", protectedBody: "Your session is protected by your password and authenticator.",
  access: "Your workspace access", accessBody: "Permissions are checked on the server for every protected request.",
  next: "Make yourself at home", nextBody: "Review organisation activity or manage your sign-in details from one place.",
  viewActivity: "Review activity", settings: "Review security", publicSite: "View public website",
  clinical: "Clinical tools", clinicalBody: "Manage physicians, schedules and appointment requests from your workspace.",
  planned: "Planned", securityTitle: "Keep access in the right hands.",
  password: "Password assistance", passwordBody: "Request a time-limited reset link. Your authenticator is still required after a password reset.",
  reset: "Request password reset", recovery: "Authenticator recovery", recoveryBody: "Saved recovery codes restore access after password verification and require setting up a new authenticator.",
  ownership: "Invitations & ownership", ownershipBody: "Invite an account, verify its MFA setup, then complete the organisation’s one-time ownership handover.",
  delivery: "Reset email delivery", deliveryBody: "SMTP acceptance is recorded in the activity log. It does not prove inbox delivery. The mail worker must be scheduled by the hosting operator.",
  dismiss: "Dismiss notification", success: "Request completed", error: "Action needed", notifications: "System notification",
} as const;
type WorkspaceDestination = {
  href: string;
  label: string;
  icon: WorkspaceIconName;
  permission?: Permission;
  summary?: string;
  highlight?: "appointments" | "physicians";
};

export const ADMIN_PHYSICIANS_PATH = "/emcrown-admin/physicians";

export const ADMIN_NAV: readonly WorkspaceDestination[] = [
  { href: "/emcrown-admin", label: ADMIN_COPY.overview, icon: "overview" },
  { href: ADMIN_PHYSICIANS_PATH, label: "Physicians", icon: "physicians", permission: "physicians:read", highlight: "physicians",
    summary: "Review physician profiles, portraits and public biographies." },
  { href: "/emcrown-admin/appointments", label: "Appointments", icon: "calendar", permission: "appointments:read", highlight: "appointments",
    summary: "Review booking requests, confirm visits and manage appointment changes." },
  { href: CONTACT_INBOX_PATH, label: CONTACT_ADMIN_COPY.title, icon: "mail", permission: "contact:read" },
  { href: "/emcrown-admin/cms", label: "Website CMS", icon: "website", permission: "content:edit",
    summary: "Edit website pages and images, then preview changes before publishing." },
  { href: "/emcrown-admin/practice", label: "Practice details", icon: "location", permission: "content:edit",
    summary: "Manage the practice address, opening hours and location map." },
  { href: "/emcrown-admin/notifications", label: "Notifications", icon: "bell", permission: "appointments:read" },
  { href: "/emcrown-admin/activity", label: ADMIN_COPY.activity, icon: "activity", permission: "audit:read" },
  { href: "/emcrown-admin/security", label: ADMIN_COPY.security, icon: "shield", permission: "portal:read",
    summary: "Find password, authenticator and account access tools." },
];

export function workspaceDestinations(role: AdminRole) {
  return ADMIN_NAV.filter(item => !item.permission || hasPermission(role, item.permission));
}

// Timed notices leave enough time to read errors; hover/focus pauses dismissal.
export const TOAST_POLICY = { successMs: 5000, errorMs: 8000, exitMs: 220 };

export const OVERVIEW_COPY = {
  intro: "Review appointments, find physician profiles and keep the practice website up to date.",
  quick: "Quick access",
  pendingAppointments: "Pending requests",
  upcomingAppointments: "Upcoming confirmed",
  publishedPhysicians: "Published profiles",
  bookablePhysicians: "Online booking enabled",
  recentActivity: "Recent activity",
  emptyActivity: "No recent account or security events.",
  unavailableActivity: "Recent activity could not be loaded.",
  activityLink: "View activity log",
} as const;
