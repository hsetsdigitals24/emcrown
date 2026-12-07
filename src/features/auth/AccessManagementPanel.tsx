"use client";
// Client controls: grant scoped access and review pending requests with fresh MFA.
import { useActionState } from "react";
import { AUTH_COPY, PERMISSION_GROUPS } from "@/config/auth";
import { HANDOVER_COPY } from "@/config/handover";
import { memberPermissionsAction, resolveAccessRequestAction } from "@/features/auth/access-actions";
import WorkspaceIcon from "@/features/auth/WorkspaceIcon";
import type { AdminRole, AuthState, Permission } from "@/types/auth";

type Member = { id: string; email: string; role: AdminRole; active: boolean; permissions: Permission[] };
type Request = { id: string; userId: string; email: string; permission: string; label: string; createdAt: string };
const initialState: AuthState = { message: "" };

function MemberPermissions({ member }: { member: Member }) {
  const [state, action, pending] = useActionState(memberPermissionsAction, initialState);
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
    <label className="access-code-label">{HANDOVER_COPY.code}
      <input className="security-code-input" name="code" placeholder={HANDOVER_COPY.codePlaceholder}
        inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" minLength={6} maxLength={6} required />
    </label>
    <button type="submit" data-intent="primary" disabled={pending}>
      <WorkspaceIcon name="shield" size={17} />{pending ? HANDOVER_COPY.pending : AUTH_COPY.savePermissions}
    </button>
    {state.message && <p role={state.success ? "status" : "alert"}>{state.message}</p>}
  </form>;
}

function RequestReview({ request }: { request: Request }) {
  const [state, action, pending] = useActionState(resolveAccessRequestAction, initialState);
  return <form action={action} className="access-request-review">
    <input type="hidden" name="requestId" value={request.id} />
    <div><strong>{request.email}</strong><span>{request.label}</span>
      <time dateTime={request.createdAt}>{new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" }).format(new Date(request.createdAt))}</time>
    </div>
    <label>Authenticator code
      <input className="security-code-input" name="code" placeholder={HANDOVER_COPY.codePlaceholder}
        inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" minLength={6} maxLength={6} required />
    </label>
    <label>Decision
      <select name="decision" defaultValue="approve">
        <option value="approve">{AUTH_COPY.approveRequest}</option>
        <option value="deny">{AUTH_COPY.denyRequest}</option>
      </select>
    </label>
    <button type="submit" data-intent="primary" disabled={pending}>
      <WorkspaceIcon name="shield" size={17} />{pending ? HANDOVER_COPY.pending : AUTH_COPY.resolveRequest}
    </button>
    {state.message && <p role={state.success ? "status" : "alert"}>{state.message}</p>}
  </form>;
}

export default function AccessManagementPanel({ members, requests }: { members: Member[]; requests: Request[] }) {
  return <div className="access-management-panel">
    <section aria-labelledby="access-requests-heading">
      <h3 id="access-requests-heading">Pending access requests</h3>
      {requests.length ? <ul className="access-request-list">{requests.map(request =>
        <li key={request.id}><RequestReview request={request} /></li>)}</ul>
        : <p className="security-note">{AUTH_COPY.noAccessRequests}</p>}
    </section>
    <section aria-labelledby="team-permissions-heading">
      <h3 id="team-permissions-heading">Team members</h3>
      {members.length ? <ul className="access-member-list">{members.map(member =>
        <li key={member.id} className="workspace-panel">
          <div className="access-member-heading"><h4>{member.email}</h4><span>{member.role.replaceAll("_", " ")}</span></div>
          <MemberPermissions member={member} />
        </li>)}</ul>
        : <p className="security-note">{AUTH_COPY.noTeamMembers}</p>}
    </section>
  </div>;
}
