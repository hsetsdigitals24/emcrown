// Client contact form: keep drafts through retries and reset after a saved response.
"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import Button from "@/components/ui/Button";
import ContactIcon from "@/components/ui/ContactIcon";
import Spinner from "@/components/ui/Spinner";
import TurnstileChallenge from "@/components/forms/TurnstileChallenge";
import type { CONTACT_COPY } from "@/config/pages/contact";
import { CONTACT_API_PATH, CONTACT_LIMITS } from "@/config/contact";
import { TURNSTILE } from "@/config/turnstile";
import type { ContactResult, ContactVerification } from "@/types/contact";

export default function ContactFields({ copy, verification }: {
  copy: typeof CONTACT_COPY; verification?: ContactVerification;
}) {
  const [token, setToken] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<ContactResult>();
  const requestId = useRef<string | null>(null);
  const inFlight = useRef(false);
  const confirmation = useRef<HTMLHeadingElement>(null);
  const nameInput = useRef<HTMLInputElement>(null);
  const restoreFocus = useRef(false);
  const preview = !verification;

  useEffect(() => {
    if (result === "sent") confirmation.current?.focus();
    else if (restoreFocus.current) {
      restoreFocus.current = false;
      nameInput.current?.focus();
    }
  }, [result]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (preview || !token || inFlight.current) return;
    inFlight.current = true;
    const fields = new FormData(event.currentTarget);
    setSending(true);
    setResult(undefined);
    try {
      requestId.current ??= crypto.randomUUID();
      const response = await fetch(CONTACT_API_PATH, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: requestId.current, name: fields.get("name"), email: fields.get("email"), message: fields.get("message"), token }),
      });
      if (response.ok) setResult("sent");
      else if (response.status === 403) setResult("challenge");
      else if (response.status === 400 || response.status === 409) setResult("invalid");
      else setResult(response.status === 429 ? "limited" : "unavailable");
    } catch {
      setResult("unavailable");
    } finally {
      setToken("");
      setAttempt(previous => previous + 1);
      inFlight.current = false;
      setSending(false);
    }
  }

  if (result === "sent") return <div className="contact-form-confirmation">
    <div className="contact-form-icon"><ContactIcon kind="mail" /></div>
    <h3 tabIndex={-1} ref={confirmation}>{copy.sent}</h3>
    <p>{copy.sentBody}</p>
    <Button onClick={() => { requestId.current = null; restoreFocus.current = true; setResult(undefined); }}>{copy.sendAnother}</Button>
  </div>;

  return <form className="contact-form" method="post" action={CONTACT_API_PATH} onSubmit={submit}
    onInput={() => { requestId.current = null; if (result === "invalid") setResult(undefined); }} aria-busy={sending}>
    <fieldset className="contact-fields" disabled={sending}>
      <label htmlFor="contact-name"><span data-cms-field="copy.name">{copy.name}</span>
        <input ref={nameInput} id="contact-name" name="name" autoComplete="name" required maxLength={CONTACT_LIMITS.name} readOnly={preview} />
      </label>
      <label htmlFor="contact-email"><span data-cms-field="copy.emailField">{copy.emailField}</span>
        <input id="contact-email" name="email" type="email" autoComplete="email" required maxLength={CONTACT_LIMITS.email} readOnly={preview} />
      </label>
      <label htmlFor="contact-body" className="contact-message-field"><span data-cms-field="copy.message">{copy.message}</span>
        <textarea id="contact-body" name="message" rows={5} required maxLength={CONTACT_LIMITS.message} aria-describedby="contact-message-hint" readOnly={preview} />
        <span id="contact-message-hint" data-cms-field="copy.messageHint">{copy.messageHint}</span>
      </label>
    </fieldset>
    <noscript><p>{copy.noScript}</p></noscript>
    {result && <p className="contact-form-error" role="alert">
      {result === "challenge" ? copy.securityCheck.rejected : copy[result]}
    </p>}
    <div className="contact-form-actions">
      {verification && <TurnstileChallenge key={attempt} siteKey={verification.siteKey} nonce={verification.nonce}
        action={TURNSTILE.contactAction} onToken={setToken} copy={copy.securityCheck} className="contact-challenge" />}
      <Button purpose="primary" type="submit" disabled={sending || !token} cmsField="copy.submit">
        {sending ? <><Spinner />{copy.sending}</> : copy.submit}
      </Button>
    </div>
  </form>;
}
