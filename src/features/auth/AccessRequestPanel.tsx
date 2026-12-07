"use client";
// Client form: request one specific workspace permission without exposing protected data.
import { useActionState } from "react";
import { requestAccessAction } from "@/features/auth/access-actions";
import { AUTH_COPY } from "@/config/auth";
import type { Permission } from "@/types/auth";
import WorkspaceIcon from "@/features/auth/WorkspaceIcon";
import type { AuthState } from "@/types/auth";

const initialState: AuthState = { message: "" };

export default function AccessRequestPanel({ permission, status, label, description }: {
  permission: Permission; status: "none" | "pending" | "denied" | "unavailable";
  label?: string; description?: string;
}) {
  const [state, action, pending] = useActionState(requestAccessAction, initialState);
  return <section className="workspace-panel access-request-panel" aria-labelledby="access-request-heading">
    <span className="security-card-icon"><WorkspaceIcon name="lock" size={21} /></span>
    <div>
      <h2 id="access-request-heading">{AUTH_COPY.accessRequestTitle}</h2>
      <p>{AUTH_COPY.accessRequestIntro}</p>
      {label && <p><strong>{label}</strong>{description ? ` — ${description}` : ""}</p>}
      {status === "pending" ? <p role="status">{AUTH_COPY.accessRequestPending}</p>
        : status === "unavailable" ? <p role="status">{AUTH_COPY.accessRequestUnavailable}</p>
          : <form action={action}>
            <input type="hidden" name="permission" value={permission} />
            <button type="submit" className="workspace-inline-action" data-intent="primary" disabled={pending}>
              <WorkspaceIcon name="mail" size={17} />{pending ? "Sending request…" : AUTH_COPY.requestAccess}
            </button>
          </form>}
      {state.message && <p role={state.success ? "status" : "alert"}>{state.message}</p>}
    </div>
  </section>;
}
