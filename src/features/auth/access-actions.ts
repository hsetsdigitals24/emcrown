"use server";
// Server actions: validate, throttle and reauthenticate access-control changes.
import { authRequestStatus } from "@/features/auth/request";
import { accessRequestSchema, accessResolutionSchema, memberPermissionsSchema } from "@/features/auth/validation";
import { resolveAccessRequest, submitAccessRequest, updateMemberPermissions } from "@/features/auth/access";
import { readSession } from "@/features/auth/session";
import { rejected } from "@/features/auth/rejected";
import { AUTH_COPY } from "@/config/auth";
import type { AuthState } from "@/types/auth";

async function rateLimited(scope: string) {
  const session = await readSession();
  if (!session) return false;
  return await authRequestStatus(scope, session.userId, 5) === "allowed";
}

export async function requestAccessAction(_: AuthState, form: FormData): Promise<AuthState> {
  const input = accessRequestSchema.safeParse({ permission: form.get("permission") });
  if (!input.success) {
    await rejected("access.requested");
    return { message: AUTH_COPY.accessRequestFailed };
  }
  try {
    if (!await rateLimited("access-request")) return { message: AUTH_COPY.accessRequestFailed };
    const result = await submitAccessRequest(input.data);
    if (result === "sent") return { message: AUTH_COPY.accessRequestSent, success: true };
    if (result === "pending") return { message: AUTH_COPY.accessRequestPending, success: true };
    if (result === "granted") return { message: AUTH_COPY.accessRequestFailed };
    return { message: AUTH_COPY.accessRequestUnavailable };
  } catch (error) {
    console.error("Access request could not be submitted.", { errorType: error instanceof Error ? error.name : "UnknownError" });
    return { message: AUTH_COPY.accessRequestFailed };
  }
}

export async function memberPermissionsAction(_: AuthState, form: FormData): Promise<AuthState> {
  const input = memberPermissionsSchema.safeParse({
    memberId: form.get("memberId"), permissions: form.getAll("permissions"), code: form.get("code"),
  });
  if (!input.success) {
    await rejected("members.permissions_updated");
    return { message: AUTH_COPY.permissionsFailed };
  }
  try {
    if (!await rateLimited("member-permissions")) return { message: AUTH_COPY.permissionsFailed };
    const success = await updateMemberPermissions(input.data);
    return success ? { message: AUTH_COPY.permissionsSaved, success: true } : { message: AUTH_COPY.permissionsFailed };
  } catch (error) {
    console.error("Member permissions could not be updated.", { errorType: error instanceof Error ? error.name : "UnknownError" });
    return { message: AUTH_COPY.permissionsFailed };
  }
}

export async function resolveAccessRequestAction(_: AuthState, form: FormData): Promise<AuthState> {
  const input = accessResolutionSchema.safeParse({
    requestId: form.get("requestId"), decision: form.get("decision"), code: form.get("code"),
  });
  if (!input.success) {
    await rejected("access.request_resolved");
    return { message: AUTH_COPY.permissionsFailed };
  }
  try {
    if (!await rateLimited("resolve-access-request")) return { message: AUTH_COPY.permissionsFailed };
    const success = await resolveAccessRequest(input.data);
    return success ? { message: AUTH_COPY.permissionsSaved, success: true } : { message: AUTH_COPY.permissionsFailed };
  } catch (error) {
    console.error("Access request review failed.", { errorType: error instanceof Error ? error.name : "UnknownError" });
    return { message: AUTH_COPY.permissionsFailed };
  }
}
