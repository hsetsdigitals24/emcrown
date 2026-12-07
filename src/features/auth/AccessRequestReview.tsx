"use client";
// Client action: resolve a pending access request with owner-only fresh MFA.
import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { AUTH_COPY } from "@/config/auth";
import { HANDOVER_COPY } from "@/config/handover";
import { resolveAccessRequestAction } from "@/features/auth/access-actions";
import WorkspaceIcon from "@/features/auth/WorkspaceIcon";
import type { AuthState } from "@/types/auth";

type Request = { id: string; email: string; permission: string; at: string };
const initialState: AuthState = { message: "" };

export default function AccessRequestReview({ request, formattedAt, onResolved }: {
  request: Request; formattedAt: string; onResolved?: () => void;
}) {
  const [state, action, pending] = useActionState(resolveAccessRequestAction, initialState);
  const router = useRouter();
  useEffect(() => {
    if (!state.success) return;
    router.refresh();
    onResolved?.();
  }, [onResolved, router, state.success]);
  return <form action={action} className="access-request-review">
    <input type="hidden" name="requestId" value={request.id} />
    <div><strong>{request.email}</strong><span>{request.permission}</span>
      <time dateTime={request.at}>{formattedAt}</time>
    </div>
    <label>{AUTH_COPY.authenticatorCode}
      <input className="security-code-input" name="code" placeholder={HANDOVER_COPY.codePlaceholder}
        inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" minLength={6} maxLength={6} required />
    </label>
    <label>{AUTH_COPY.requestDecision}
      <select name="decision" defaultValue="approve">
        <option value="approve">{AUTH_COPY.approveRequest}</option>
        <option value="deny">{AUTH_COPY.denyRequest}</option>
      </select>
    </label>
    <button type="submit" className="workspace-inline-action" data-intent="primary" disabled={pending}>
      <WorkspaceIcon name="shield" size={17} />{pending ? HANDOVER_COPY.pending : AUTH_COPY.resolveRequest}
    </button>
    {state.message && <p role={state.success ? "status" : "alert"}>{state.message}</p>}
  </form>;
}
