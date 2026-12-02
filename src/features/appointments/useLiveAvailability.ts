// Client availability: coalesce refreshes and check the server again before moving forward.
"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { BOOKING_SETTINGS } from "@/config/booking";
import { LIVE_AVAILABILITY_POLICY } from "@/config/live-booking";
import { practiceDate } from "@/features/booking/time";
import { clinicalRequest } from "@/features/clinical/client";
import { availabilitySchema } from "@/features/clinical/contracts";
import type { AvailabilitySlot } from "@/types/clinical";

export function useLiveAvailability(initial: AvailabilitySlot[], enabled: boolean) {
  const [slots, setSlots] = useState(initial);
  const [status, setStatus] = useState<"idle" | "checking" | "updated" | "failed">("idle");
  const pending = useRef<Promise<AvailabilitySlot[] | null> | null>(null);
  const refresh = useCallback(() => {
    if (pending.current) return pending.current;
    setStatus("checking");
    const from = practiceDate(new Date().toISOString(), BOOKING_SETTINGS.timeZone);
    const signal = AbortSignal.timeout(LIVE_AVAILABILITY_POLICY.timeoutMs);
    pending.current = clinicalRequest("/api/booking/availability?from=" + from, availabilitySchema, undefined, signal).then(result => {
      if (!result.ok) { setStatus("failed"); return null; }
      setSlots(result.data);
      setStatus("updated");
      return result.data;
    }).finally(() => { pending.current = null; });
    return pending.current;
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const check = () => { if (document.visibilityState === "visible") void refresh(); };
    check();
    const timer = window.setInterval(check, LIVE_AVAILABILITY_POLICY.refreshMs);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("focus", check);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("focus", check);
    };
  }, [enabled, refresh]);

  return { slots, status, refresh };
}
