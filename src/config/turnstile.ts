// Shared Turnstile settings and diagnostic categories contain no visitor information.
export const TURNSTILE = {
  origin: "https://challenges.cloudflare.com",
  action: "booking",
  contactAction: "contact",
  scriptTimeoutMs: 12_000,
  widgetTimeoutMs: 35_000,
} as const;
export type TurnstileAction = typeof TURNSTILE.action | typeof TURNSTILE.contactAction;

export const CHALLENGE_FAILURES = ["script-load", "frame-load", "site-key", "hostname", "timeout",
  "unsupported-browser", "challenge-rejected", "widget-error"] as const;
export type ChallengeFailure = typeof CHALLENGE_FAILURES[number];

export function classifyChallengeError(code: string): ChallengeFailure {
  if (code === "110200") return "hostname";
  if (["110100", "110110", "400020"].includes(code)) return "site-key";
  if (["110600", "110620"].includes(code)) return "timeout";
  if (code === "200500") return "frame-load";
  if (/^(300|600)\d{3}$/.test(code)) return "challenge-rejected";
  return "widget-error";
}
