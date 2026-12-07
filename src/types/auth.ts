// Shared contracts: organisation permissions and safe form responses.
export const ADMIN_ROLES = ["super_admin", "admin", "staff"] as const;
export type AdminRole = typeof ADMIN_ROLES[number];
export const PERMISSIONS = [
  "portal:read", "notifications:read", "audit:read", "members:manage",
  "content:read", "content:edit", "content:publish",
  "physicians:read", "physicians:profile", "physicians:edit", "physicians:manage",
  "appointments:read", "appointments:manage", "contact:read",
] as const;
export type Permission = typeof PERMISSIONS[number];
export const DEFAULT_MEMBER_PERMISSIONS = ["portal:read", "notifications:read"] as const satisfies readonly Permission[];
export const GRANTABLE_PERMISSIONS = [
  "audit:read", "content:read", "content:edit", "content:publish",
  "physicians:read", "physicians:profile", "physicians:edit", "physicians:manage",
  "appointments:read", "appointments:manage", "contact:read",
] as const satisfies readonly Permission[];
export type AuthState = { message: string; success?: boolean };
export type AuthMode = "login" | "forgot" | "reset" | "password" | "mfa" | "accept" | "recovery";
export type SessionStage = "password" | "enroll" | "mfa" | "full";
export const AUDIT_ACTIONS = [
  "organisation.seeded", "auth.login", "auth.logout", "auth.password_changed",
  "auth.reset_requested", "auth.reset_completed", "auth.reset_email",
  "auth.mfa_enrolled", "auth.mfa_verified", "auth.rate_limited",
  "portal.viewed", "audit.viewed", "access.denied",
  "members.invited", "members.accepted", "ownership.transferred",
  "auth.recovery_generated", "auth.recovered", "auth.invitation_email",
  "contact.viewed", "members.viewed", "members.permissions_updated",
  "access.requested", "access.request_email", "access.request_resolved",
] as const;
export type AuditAction = typeof AUDIT_ACTIONS[number];

export type SecurityState = AuthState & { codes?: string[] };
