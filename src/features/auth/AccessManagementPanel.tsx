"use client";
// Client controls: grant scoped access and review pending requests with fresh MFA.
import { useActionState, useEffect, useId, useRef } from "react";
import { useRouter } from "next/navigation";
import { AUTH_COPY, PERMISSION_GROUPS } from "@/config/auth";
import { BOOKING_SETTINGS } from "@/config/booking";
import { HANDOVER_COPY } from "@/config/handover";
import { memberPermissionsAction } from "@/features/auth/access-actions";
import AccessRequestReview from "@/features/auth/AccessRequestReview";
import WorkspaceIcon from "@/features/auth/WorkspaceIcon";
import type { AdminRole, AuthState, Permission } from "@/types/auth";

type Member = { id: string; email: string; role: AdminRole; active: boolean; permissions: Permission[] };
type Request = { id: string; userId: string; email: string; permission: string; label: string; createdAt: string };
const initialState: AuthState = { message: "" };
function formatRequestTime(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium", timeStyle: "short", timeZone: BOOKING_SETTINGS.timeZone,
  }).format(new Date(value));
}

function MemberPermissions({ member }: { member: Member }) {
  const [state, action, pending] = useActionState(memberPermissionsAction, initialState);
  const dialog = useRef<HTMLDialogElement>(null);
  const wasPending = useRef(false);
  const codeId = useId();
  const titleId = useId();
  const router = useRouter();
  useEffect(() => {
    if (wasPending.current && !pending && state.success) {
      dialog.current?.close();
      router.refresh();
    }
    wasPending.current = pending;
  }, [pending, router, state.success]);
  if (member.role === "super_admin") return <p className="security-note">Super admin — full access and team management.</p>;
  if (!member.active) return <p className="security-note">Inactive account — access is disabled.</p>;
  return <form action={action} className="access-member-form">
    <input type="hidden" name="memberId" value={member.id} />
    <div className="access-permission-groups">
      {PERMISSION_GROUPS.map(group => <fieldset key={group.title}>
        <legend>{group.title}</legend>
        {group.permissions.map(item => <label key={item.permission} className="admin-checkbox">
          <input type="checkbox" name="permissions" value={item.permission} defaultChecked={member.permissions.includes(item.permission)} />
          <span><strong>{item.label}</strong><small>{item.description}</small></span>
        </label>)}
      </fieldset>)}
    </div>
    <button type="button" className="workspace-inline-action" data-intent="primary" disabled={pending}
      onClick={() => dialog.current?.showModal()}>
      <WorkspaceIcon name="shield" size={17} />{pending ? HANDOVER_COPY.pending : AUTH_COPY.savePermissions}
    </button>
    <dialog ref={dialog} className="admin-confirm access-code-dialog" aria-labelledby={titleId}>
      <h2 id={titleId}>{AUTH_COPY.savePermissions}</h2>
      <p>{AUTH_COPY.confirmPermissionChangeHelp}</p>
      <label className="access-code-label" htmlFor={codeId}>{HANDOVER_COPY.code}
        <input id={codeId} className="security-code-input" name="code" placeholder={HANDOVER_COPY.codePlaceholder}
          inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" minLength={6} maxLength={6} required autoFocus />
      </label>
      {state.message && !state.success && <p role="alert">{state.message}</p>}
      <div className="admin-confirm-actions">
        <button type="button" data-intent="secondary" onClick={() => dialog.current?.close()}>{AUTH_COPY.cancel}</button>
        <button type="submit" className="workspace-inline-action" data-intent="primary" disabled={pending}>
          <WorkspaceIcon name="shield" size={17} />{pending ? HANDOVER_COPY.pending : AUTH_COPY.savePermissions}
        </button>
      </div>
    </dialog>
    {state.message && state.success && <p role="status">{state.message}</p>}
  </form>;
}

export default function AccessManagementPanel({ members, requests }: { members: Member[]; requests: Request[] }) {
  return <div className="access-management-panel">
    <section aria-labelledby="access-requests-heading">
      <h3 id="access-requests-heading">Pending access requests</h3>
      {requests.length ? <ul className="access-request-list">{requests.map(request =>
        <li key={request.id}><AccessRequestReview request={{
          id: request.id, email: request.email, permission: request.label, at: request.createdAt,
        }} formattedAt={formatRequestTime(request.createdAt)} /></li>)}</ul>
        : <p className="security-note">{AUTH_COPY.noAccessRequests}</p>}
    </section>
    <section aria-labelledby="team-permissions-heading">
      <h3 id="team-permissions-heading">Team members</h3>
      {members.length ? <ul className="access-member-list">{members.map(member =>
        <li key={member.id} className="workspace-panel access-member">
          <details className="access-member-disclosure">
            <summary className="access-member-heading">
              <span className="access-member-email">{member.email}</span>
              <span className="access-member-role">{member.role.replaceAll("_", " ")}</span>
              <WorkspaceIcon name="chevronDown" size={18} />
            </summary>
            <div className="access-member-content"><MemberPermissions member={member} /></div>
          </details>
        </li>)}</ul>
        : <p className="security-note">{AUTH_COPY.noTeamMembers}</p>}
    </section>
  </div>;
}
