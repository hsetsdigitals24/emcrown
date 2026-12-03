// Client booking adapter: keep existing health-data-free challenge diagnostics.
"use client";
import TurnstileChallenge from "@/components/forms/TurnstileChallenge";
import { TURNSTILE, type ChallengeFailure } from "@/config/turnstile";
import type { BookingCopy } from "@/config/booking-copy";

function reportFailure(failure: ChallengeFailure) {
  void fetch("/api/booking/challenge-feedback", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ failure }),
  }).catch(() => {});
}

export default function BookingChallenge({ siteKey, nonce, onToken, copy }: {
  siteKey: string; nonce?: string; onToken: (token: string) => void; copy: BookingCopy["securityCheck"];
}) {
  return <TurnstileChallenge siteKey={siteKey} nonce={nonce} onToken={onToken} copy={copy}
    action={TURNSTILE.action} onFailure={reportFailure} className="booking-challenge" />;
}
