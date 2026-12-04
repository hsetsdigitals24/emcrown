"use server";
// Server actions: validate, rate-limit and reauthenticate every security mutation.
import { redirect } from "next/navigation";
import { mfaSchema, inviteSchema, transferSchema, acceptSchema, recoverySchema } from "@/features/auth/validation";
import { validateRequest } from "@/features/auth/request";
import { readSession, clearSessionCookie, setSessionCookie } from "@/features/auth/session";
import { generateRecoveryCodes, recoverAuthenticator } from "@/features/auth/recovery";
import { inviteMember, acceptInvitation } from "@/features/auth/invitations";
import { transferOwnership } from "@/features/auth/ownership";
import { rejected } from "@/features/auth/rejected";
import { HANDOVER_COPY as copy } from "@/config/handover";
import type { AuthState, SecurityState } from "@/types/auth";
const failed = { message: copy.failed };
async function allowed(scope: string) {
  const session = await readSession();
  return session && await validateRequest(scope, session.userId, 5);
}
export async function inviteAction(_: SecurityState, form: FormData): Promise<SecurityState> {
  const input = inviteSchema.safeParse(Object.fromEntries(form));
  if (!input.success) { await rejected("members.invited"); return { message: copy.inviteInvalid }; }
  let phase = "request-check";
  try {
    if (!await allowed("invite")) return failed;
    phase = "invitation";
    const result = await inviteMember(input.data.email, input.data.code);
    if (result === "invited") return { message: copy.sent, success: true };
    if (result === "invalid-code") return { message: copy.inviteCodeInvalid };
    if (result === "email-unavailable") return { message: copy.inviteEmailUnavailable };
    return { message: copy.inviteNotOwner };
  } catch (error) {
    const code = error && typeof error === "object" && "code" in error
      && typeof error.code === "string" && /^[A-Z0-9_]{2,16}$/.test(error.code) ? error.code : undefined;
    const stackFrames = error instanceof Error ? error.stack?.split("\n").slice(1, 7).map(frame => frame.trim()) : undefined;
    console.error("Team invitation failed", {
      phase, errorType: error instanceof Error ? error.name : "UnknownError", code, stackFrames,
    });
    return failed;
  }
}
export async function codesAction(_: SecurityState, form: FormData): Promise<SecurityState> {
  const input = mfaSchema.safeParse(Object.fromEntries(form));
  if (!input.success) { await rejected("auth.recovery_generated"); return failed; }
  try {
    if (!await allowed("recovery-generate")) return failed;
    const codes = await generateRecoveryCodes(input.data.code);
    return codes ? { message: copy.generated, success: true, codes } : failed;
  } catch { return failed; }
}
export async function transferAction(_: SecurityState, form: FormData): Promise<SecurityState> {
  const input = transferSchema.safeParse(Object.fromEntries(form));
  if (!input.success) { await rejected("ownership.transferred"); return failed; }
  try {
    if (!await allowed("transfer") || !await transferOwnership(input.data.targetId, input.data.code)) return failed;
    await clearSessionCookie();
  } catch { return failed; }
  redirect("/emcrown-admin/login");
}
export async function acceptAction(_: AuthState, form: FormData): Promise<AuthState> {
  const input = acceptSchema.safeParse(Object.fromEntries(form));
  if (!input.success) { await rejected("members.accepted"); return failed; }
  try {
    if (!await validateRequest("accept", input.data.token, 5)) return failed;
    const session = await acceptInvitation(input.data.token, input.data.password);
    if (!session) return failed;
    await setSessionCookie(session);
  } catch { return failed; }
  redirect("/emcrown-admin/mfa");
}
export async function recoverAction(_: AuthState, form: FormData): Promise<AuthState> {
  const input = recoverySchema.safeParse(Object.fromEntries(form));
  if (!input.success) { await rejected("auth.recovered"); return failed; }
  try {
    if (!await allowed("recover")) return failed;
    const session = await recoverAuthenticator(input.data.code);
    if (!session) return failed;
    await setSessionCookie(session);
  } catch { return failed; }
  redirect("/emcrown-admin/mfa");
}
