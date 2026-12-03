// Client verification: clear expired tokens and retry without losing form entries.
"use client";
import { useEffect, useRef, useState } from "react";
import Button from "@/components/ui/Button";
import Spinner from "@/components/ui/Spinner";
import { TURNSTILE, classifyChallengeError, type ChallengeFailure, type TurnstileAction } from "@/config/turnstile";
import { loadTurnstile } from "@/components/forms/turnstile-client";

export default function TurnstileChallenge({ siteKey, nonce, action, onToken, copy, onFailure, className }: {
  siteKey: string; nonce?: string; action: TurnstileAction; onToken: (token: string) => void;
  copy: { checking: string; failed: string; expired: string; retry: string };
  onFailure?: (failure: ChallengeFailure) => void; className?: string;
}) {
  const target = useRef<HTMLDivElement>(null);
  const [attempt, setAttempt] = useState(0);
  const [phase, setPhase] = useState<"checking" | "verified" | "failed" | "expired">("checking");

  useEffect(() => {
    let active = true;
    let finished = false;
    let dispose = () => {};
    let timer: number | undefined;
    function fail(failure: ChallengeFailure) {
      if (!active || finished) return;
      finished = true;
      window.clearTimeout(timer);
      onToken("");
      setPhase("failed");
      onFailure?.(failure);
    }
    void loadTurnstile(nonce).then(api => {
      if (!active || !target.current) return;
      timer = window.setTimeout(() => fail("timeout"), TURNSTILE.widgetTimeoutMs);
      try {
        const id = api.render(target.current, {
          sitekey: siteKey, action, retry: "never",
          ...(action === TURNSTILE.contactAction ? { appearance: "interaction-only", size: "compact", "response-field": false } : {}),
          callback: token => {
            if (!active || finished) return;
            window.clearTimeout(timer);
            onToken(token);
            setPhase("verified");
          },
          "expired-callback": () => {
            if (!active || finished) return;
            finished = true;
            window.clearTimeout(timer);
            onToken("");
            setPhase("expired");
          },
          "error-callback": code => { fail(classifyChallengeError(code)); return true; },
          "timeout-callback": () => fail("timeout"),
          "unsupported-callback": () => fail("unsupported-browser"),
        });
        dispose = () => api.remove(id);
      } catch { fail("widget-error"); }
    }, () => fail("script-load"));
    return () => {
      active = false;
      window.clearTimeout(timer);
      onToken("");
      dispose();
    };
  }, [action, attempt, nonce, onFailure, onToken, siteKey]);

  const retry = phase === "failed" || phase === "expired";
  return <div className={className}>
    <div ref={target} hidden={retry} />
    <p role="status">
      {phase === "checking" && <><Spinner />{copy.checking}</>}
      {phase === "failed" && copy.failed}{phase === "expired" && copy.expired}
    </p>
    {retry && <Button onClick={() => { setPhase("checking"); setAttempt(count => count + 1); }}>{copy.retry}</Button>}
  </div>;
}
