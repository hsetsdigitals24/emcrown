// Browser-only script loader: share one successful load and allow a fresh attempt on failure.
import { TURNSTILE, type TurnstileAction } from "@/config/turnstile";

type Turnstile = {
  render: (target: HTMLElement, options: {
    sitekey: string;
    action: TurnstileAction;
    appearance?: "interaction-only";
    size?: "compact";
    "response-field"?: false;
    retry: "never";
    callback: (token: string) => void;
    "expired-callback": () => void;
    "error-callback": (code: string) => boolean;
    "timeout-callback": () => void;
    "unsupported-callback": () => void;
  }) => string;
  remove: (id: string) => void;
};

const turnstile = () => (window as Window & { turnstile?: Turnstile }).turnstile;
let pending: Promise<Turnstile> | undefined;

export function loadTurnstile(nonce?: string): Promise<Turnstile> {
  const loaded = turnstile();
  if (loaded) return Promise.resolve(loaded);
  if (pending) return pending;
  pending = new Promise<Turnstile>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = TURNSTILE.origin + "/turnstile/v0/api.js?render=explicit";
    script.async = true;
    if (nonce) script.nonce = nonce;
    const timer = window.setTimeout(fail, TURNSTILE.scriptTimeoutMs);
    function fail() {
      window.clearTimeout(timer);
      script.remove();
      reject(new Error("Turnstile script unavailable"));
    }
    script.onerror = fail;
    script.onload = () => {
      const api = turnstile();
      if (!api) { fail(); return; }
      window.clearTimeout(timer);
      resolve(api);
    };
    document.head.append(script);
  }).finally(() => { pending = undefined; });
  return pending;
}
