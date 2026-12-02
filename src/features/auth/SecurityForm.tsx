// Client island: reauthenticated invitation/transfer controls and memory-only recovery codes.
"use client";
import { useActionState, useId, useRef, useSyncExternalStore } from "react";
import { inviteAction, codesAction, transferAction } from "@/features/auth/security-actions";
import { HANDOVER_COPY as copy } from "@/config/handover";
import SecurityRecoveryCodes from "@/features/auth/SecurityRecoveryCodes";
import WorkspaceIcon from "@/features/auth/WorkspaceIcon";
import { useAuthFeedback } from "@/features/auth/useAuthFeedback";
import type { SecurityState } from "@/types/auth";

const controls = {
  invite: { action: inviteAction, label: copy.invite, icon: "mail", intent: "primary" },
  codes: { action: codesAction, label: copy.generate, icon: "key", intent: "caution" },
  transfer: { action: transferAction, label: copy.transfer, icon: "alert", intent: "danger" },
} as const;
const initialState: SecurityState = { message: "" };
const subscribe = () => () => {};

export default function SecurityForm({ mode, candidates = [] }: {
  mode: keyof typeof controls; candidates?: { id: string; email: string }[];
}) {
  const control = controls[mode];
  // Previous results may contain recovery codes that must stay out of later requests.
  const [state, action, pending] = useActionState<SecurityState, FormData>((_, form) => control.action(initialState, form), initialState);
  const codeHintId = useId();
  const submit = useRef<HTMLButtonElement>(null);
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  useAuthFeedback(state, pending);

  return (
    <form action={action} className="admin-form security-form" data-mode={mode}>
      <fieldset className="admin-fields" disabled={!ready || pending}>
        {mode === "invite" && <label>{copy.email}<input type="email" name="email" autoComplete="email" maxLength={254} required /></label>}
        {mode === "transfer" && <label>{copy.target}<select name="targetId" defaultValue="" required>
          <option value="" disabled>{copy.choose}</option>
          {candidates.map(candidate => <option value={candidate.id} key={candidate.id}>{candidate.email}</option>)}
        </select></label>}
        <label>{copy.code}
          <input className="security-code-input" name="code" placeholder={copy.codePlaceholder} aria-describedby={codeHintId}
            inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" minLength={6} maxLength={6} required />
          <small id={codeHintId}>{copy.codeHint}</small>
        </label>
        {mode === "transfer" && <label className="admin-checkbox"><input type="checkbox" name="confirm" required />{copy.confirm}</label>}
        <button ref={submit} data-intent={control.intent} type="submit" className="admin-button" disabled={mode === "transfer" && !candidates.length}>
          <WorkspaceIcon name={control.icon} size={17} />{pending ? copy.pending : control.label}
        </button>
      </fieldset>
      {state.codes && !pending && <SecurityRecoveryCodes codes={state.codes} onAcknowledge={() => submit.current?.focus()} />}
    </form>
  );
}
