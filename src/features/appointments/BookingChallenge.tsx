// Client booking verification: clear expired tokens and recover without losing the review.
"use client";
import { useEffect, useRef, useState } from "react";
import Button from "@/components/ui/Button";
import Spinner from "@/components/ui/Spinner";
import type { BookingCopy } from "@/config/booking-copy";
import { TURNSTILE, classifyChallengeError, type ChallengeFailure } from "@/config/turnstile";
import { loadTurnstile } from "@/features/appointments/turnstile-client";

function reportFailure(failure: ChallengeFailure) {
  // Send only a fixed category, never an error message, token or booking field.
  void fetch("/api/booking/challenge-feedback", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ failure }),
  }).catch(() => {});
}

export default function BookingChallenge({ siteKey, nonce, onToken, copy }: {
  siteKey: string; nonce?: string; onToken: (token: string) => void; copy: BookingCopy["securityCheck"];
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
      reportFailure(failure);
    }
    void loadTurnstile(nonce).then(api => {
      if (!active || !target.current) return;
      timer = window.setTimeout(() => fail("timeout"), TURNSTILE.widgetTimeoutMs);
      try {
        const id = api.render(target.current, {
          sitekey: siteKey, action: TURNSTILE.action, retry: "never",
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
  }, [attempt, nonce, onToken, siteKey]);

  const retry = phase === "failed" || phase === "expired";
  return <div className="booking-challenge">
    <div ref={target} hidden={retry} />
    <p role="status">
      {phase === "checking" && <><Spinner />{copy.checking}</>}
      {phase === "failed" && copy.failed}{phase === "expired" && copy.expired}
    </p>
    {retry && <Button onClick={() => { setPhase("checking"); setAttempt(count => count + 1); }}>{copy.retry}</Button>}
  </div>;
}
