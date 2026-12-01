"use client";
// Client island: accessible forms with shared validation; no browser credential storage.
import { useActionState, useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import Link from "next/link";
import { acceptAction, recoverAction } from "@/features/auth/security-actions";
import { HANDOVER_COPY } from "@/config/handover";
import { useAuthFeedback } from "@/features/auth/useAuthFeedback";
import { loginAction, forgotAction, resetAction, passwordAction, mfaAction } from "@/features/auth/actions";
import { loginSchema, forgotSchema, resetSchema, passwordSchema, mfaSchema, acceptSchema, recoverySchema } from "@/features/auth/validation";
import type { AuthMode, AuthState } from "@/types/auth";
import { AUTH_COPY } from "@/config/auth";
const actions = { login: loginAction, forgot: forgotAction, reset: resetAction, password: passwordAction, mfa: mfaAction, accept: acceptAction, recovery: recoverAction };
const schemas = { login: loginSchema, forgot: forgotSchema, reset: resetSchema, password: passwordSchema, mfa: mfaSchema, accept: acceptSchema, recovery: recoverySchema };
const labels = { login: AUTH_COPY.login, forgot: AUTH_COPY.send, reset: AUTH_COPY.reset, password: AUTH_COPY.reset, mfa: AUTH_COPY.mfa, accept: HANDOVER_COPY.accept, recovery: HANDOVER_COPY.recover };
const initial: AuthState = { message: "" };
const subscribe = () => () => {};

function submitCompleteCode(input: HTMLInputElement) {
  // Authenticator apps may group copied digits with spaces.
  const code = input.value.replace(/\s/g, "");
  if (input.value !== code) input.value = code;
  if (mfaSchema.shape.code.safeParse(code).success) input.form?.requestSubmit();
}

export default function AuthForm({ mode, blocked = false }: { mode: AuthMode; blocked?: boolean }) {
  const [state, action, pending] = useActionState(actions[mode], initial);
  const [token, setToken] = useState("");
  const [validation, setValidation] = useState<AuthState | null>(null);
  const submitting = useRef(false);
  const codeInput = useRef<HTMLInputElement>(null);
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  const validationMessage = mode === "mfa" ? AUTH_COPY.mfaCodeHint : AUTH_COPY.invalid;
  useAuthFeedback(validation ?? state, pending);

  useEffect(() => {
    if (pending) return;
    submitting.current = false;
    const input = codeInput.current;
    if (mode === "mfa" && state.message && !state.success && input) {
      input.value = "";
      input.focus();
    }
  }, [mode, pending, state]);

  useEffect(() => {
    if ((mode === "reset" || mode === "accept")) {
      // Fragments never reach HTTP logs. Remove the secret before any navigation.
      const params = new URLSearchParams(window.location.hash.slice(1));
      const fragmentToken = params.get("token");
      window.history.replaceState(null, "", window.location.pathname);
      // Keep the browser-only fragment in component memory across hydration renders.
      if (fragmentToken) queueMicrotask(() => setToken(fragmentToken));
    }
  }, [mode]);

  function submit(event: FormEvent<HTMLFormElement>) {
    if (!ready || blocked || pending || submitting.current) {
      event.preventDefault();
      return;
    }
    if (!schemas[mode].safeParse(Object.fromEntries(new FormData(event.currentTarget))).success) {
      event.preventDefault();
      setValidation({ message: validationMessage });
      return;
    }
    submitting.current = true;
    setValidation(null);
  }

  function reportInvalid(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const firstInvalid = event.currentTarget.querySelector<HTMLInputElement>("input:invalid");
    if (firstInvalid && event.target === firstInvalid) {
      firstInvalid.focus();
      setValidation({ message: validationMessage });
    }
  }

  const newPassword = mode === "reset" || mode === "password" || mode === "accept";
  return <form action={action} className="admin-form" aria-busy={pending} onSubmit={submit} onInvalid={reportInvalid}>
    <fieldset disabled={blocked || !ready || pending || (state.success && (mode === "reset" || mode === "accept"))} className="admin-fields">
      {(mode === "login" || mode === "forgot") && <label>{AUTH_COPY.email}
        <input name="email" type="email" autoComplete="username" required maxLength={254} /></label>}
      {(mode === "login" || newPassword) && <label>{newPassword ? AUTH_COPY.newPassword : AUTH_COPY.password}
        <input name="password" type="password" autoComplete={newPassword ? "new-password" : "current-password"}
          required minLength={newPassword ? 12 : 1} maxLength={128} /></label>}
      {newPassword && <><p className="text-sm text-textSecondary" id="password-help">{AUTH_COPY.passwordHelp}</p>
        <label>{AUTH_COPY.confirmPassword}<input name="confirmPassword" type="password" autoComplete="new-password"
          required minLength={12} maxLength={128} aria-describedby="password-help" /></label></>}
      {mode === "mfa" && <label>{AUTH_COPY.code}
        <input ref={codeInput} name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" aria-describedby="mfa-code-help"
          onChange={event => submitCompleteCode(event.currentTarget)} required />
        <small id="mfa-code-help" className="font-normal text-textSecondary">{AUTH_COPY.mfaAutoSubmit}</small>
      </label>}
      {(mode === "reset" || mode === "accept") && <input name="token" type="hidden" value={token} />}
      {mode === "recovery" && <label>{HANDOVER_COPY.recoveryCode}<input name="code" autoComplete="off" autoCapitalize="none" spellCheck={false} required maxLength={35} /></label>}
      <button className="admin-button" type="submit">{pending ? AUTH_COPY.pending : labels[mode]}</button>
    </fieldset>
    {mode === "login" && <Link href="/emcrown-admin/forgot-password">{AUTH_COPY.forgot}</Link>}
    <noscript><p>{AUTH_COPY.unavailable}</p></noscript>
  </form>;
}
