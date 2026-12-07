// Shared policy: keep timings, permissions and editable portal copy together.
import type { AdminRole, Permission } from "@/types/auth";
import { DEFAULT_MEMBER_PERMISSIONS } from "@/types/auth";
export const AUTH_POLICY = {
  sessionSeconds: 8 * 60 * 60, challengeSeconds: 10 * 60,
  idleSeconds: 30 * 60, resetSeconds: 30 * 60, rateSeconds: 15 * 60,
  issuer: "Emcrown Physician Services",
} as const;

export const PERMISSION_GROUPS: readonly {
  title: string;
  permissions: readonly { permission: Exclude<Permission, "portal:read" | "notifications:read" | "members:manage">; label: string; description: string }[];
}[] = [
  { title: "Physicians", permissions: [
    { permission: "physicians:read", label: "View physician directory", description: "See the physician list and basic directory information." },
    { permission: "physicians:profile", label: "View physician profiles", description: "See full profile details and attached CVs." },
    { permission: "physicians:edit", label: "Edit physician records", description: "Change physician profile details." },
    { permission: "physicians:manage", label: "Manage physicians", description: "Manage availability, schedules, visibility and archive status." },
  ] },
  { title: "Appointments", permissions: [
    { permission: "appointments:read", label: "View appointments", description: "See appointment records and related operational details." },
    { permission: "appointments:manage", label: "Manage appointments", description: "Confirm, cancel, complete, mark no-show and reschedule appointments." },
  ] },
  { title: "Website CMS", permissions: [
    { permission: "content:read", label: "View CMS content", description: "Review drafts, revisions and previews." },
    { permission: "content:edit", label: "Edit CMS content", description: "Save website content and manage media." },
    { permission: "content:publish", label: "Publish CMS content", description: "Publish or withdraw website content." },
  ] },
  { title: "Other workspace access", permissions: [
    { permission: "contact:read", label: "View contact inbox", description: "Read submitted contact messages." },
    { permission: "audit:read", label: "View activity log", description: "Review organisation activity and access events." },
  ] },
];
export function permissionDetails(permission: Permission) {
  for (const group of PERMISSION_GROUPS) {
    const item = group.permissions.find(entry => entry.permission === permission);
    if (item) return { ...item, group: group.title };
  }
  return {
    permission,
    group: "Workspace",
    label: permission === "notifications:read" ? "View notifications" : "Open the workspace",
    description: "Use the organisation workspace.",
  };
}

const impliedPermissions: Partial<Record<Permission, readonly Permission[]>> = {
  "physicians:profile": ["physicians:read"],
  "physicians:edit": ["physicians:read", "physicians:profile"],
  "physicians:manage": ["physicians:read", "physicians:profile"],
  "appointments:manage": ["appointments:read"],
  "content:edit": ["content:read"],
  "content:publish": ["content:read"],
};
export function hasPermission(role: AdminRole, permission: Permission, assigned: readonly Permission[] = DEFAULT_MEMBER_PERMISSIONS) {
  if (role === "super_admin") return true;
  return assigned.includes(permission) || assigned.some(grant => impliedPermissions[grant]?.includes(permission));
}

export const AUTH_COPY = {
  brand: "Emcrown", eyebrow: "Organisation workspace", title: "Staff sign in",
  intro: "Secure access for authorised administrators and staff.",
  email: "Work email", password: "Password", newPassword: "New password",
  confirmPassword: "Confirm new password", code: "Authenticator code",
  login: "Sign in", forgot: "Forgot password?", forgotTitle: "Reset your password",
  forgotIntro: "Enter your account email. If eligible, we will email a reset link.",
  send: "Send reset link", resetTitle: "Choose a new password", reset: "Save password",
  passwordTitle: "Replace your temporary password",
  passwordHelp: "Use 12–128 characters. Do not reuse the temporary password.",
  mfaTitle: "Verify your identity", mfa: "Verify code",
  mfaCodeHint: "Enter the six digits from your authenticator app.",
  mfaAutoSubmit: "Verification starts after all six digits are entered.",
  mfaCodeInvalid: "That code didn’t verify. Wait for a new code in your authenticator app and try again.",
  mfaExpired: "Your sign-in has expired. Go back to sign in and try again.",
  mfaRateLimited: `Too many code attempts. Wait up to ${AUTH_POLICY.rateSeconds / 60} minutes, then try a new code.`,
  enrollTitle: "Set up your authenticator",
  enrollHelp: "Add this setup key to your authenticator app, then enter its six-digit code. Keep the key private.",
  enrollQrHelp: "Scan this QR code in your authenticator app, then enter the six-digit code it generates below.",
  enrollQrAlt: "QR code to add your Emcrown account to an authenticator app",
  enrollManual: "Cannot scan? Enter the setup key manually",
  enrollPrivate: "Keep the QR code and setup key private. You only need to add this account once.",
  backToMfa: "Back to authenticator verification", backToWebsite: "Back to website",
  backToWorkspace: "Back to workspace", backNavigation: "Back navigation",
  back: "Back to sign in", pending: "Please wait…", loading: "Loading secure workspace…",
  genericError: "We could not complete this request. Please try again.",
  invalid: "Check your details and try again.",
  resetSent: "If this account is eligible, a password reset link will be sent shortly.",
  resetDone: "Password updated. Sign in with your new password and authenticator.",
  unavailable: "Staff sign-in is awaiting secure configuration. Please contact your administrator.",
  dashboard: "Organisation overview", dashboardIntro: "Review your workspace and the areas you have been authorised to access.",
  audit: "Activity log", auditIntro: "Recent activity for this organisation, recorded in UTC. Credentials and patient details are excluded.",
  auditColumns: ["Time (UTC)", "What happened", "Actor ID", "Role", "Result"],
  emptyAudit: "No activity recorded.", logout: "Sign out", role: "Your role",
  denied: "You do not have permission to access this area.", home: "Organisation home",
  accessRequestTitle: "Request access", accessRequestIntro: "This area is restricted. You can ask the super admin to grant access.",
  requestAccess: "Request access", accessRequestPending: "Your request is waiting for the super admin.",
  accessRequestSent: "Your request was sent to the super admin.", accessRequestFailed: "We could not submit this request. Please try again.",
  accessRequestUnavailable: "Access requests are temporarily unavailable. Please contact the super admin.",
  accessManagementTitle: "Admin permissions", accessManagementIntro: "Grant only the workspace access each team member needs. New accounts start with dashboard and notifications only.",
  savePermissions: "Save permissions", permissionsSaved: "Permissions updated.", permissionsFailed: "Permissions could not be updated. Check your authenticator code and try again.",
  resolveRequest: "Review access request", approveRequest: "Grant requested access", denyRequest: "Deny request",
  authenticatorCode: "Authenticator code", requestDecision: "Decision", cancel: "Cancel",
  confirmPermissionChangeHelp: "Confirm this permission change with your authenticator code.",
  noAccessRequests: "There are no pending access requests.", noTeamMembers: "No active team accounts yet.",
  errorTitle: "Workspace unavailable", retry: "Try again", notFound: "Workspace page not found",
  emailSubject: "Reset your Emcrown staff password",
  emailBody: "Use this link to reset your staff password. It expires in 30 minutes and can be used once. If you did not request this, ignore this email.",
  accessEmailSubject: "A team member requested Emcrown workspace access",
  accessEmailAction: "Review access request",
} as const;
