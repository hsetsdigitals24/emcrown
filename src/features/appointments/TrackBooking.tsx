// Client status lookup: send reference and email in a POST body, never a URL.
"use client";
import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { z } from "zod";
import { clinicalRequest } from "@/features/clinical/client";
import { BOOKING_TRACKING_COPY as copy } from "@/config/booking-tracking";
import { BOOKING_SETTINGS } from "@/config/booking";
import { formatDay, formatTime, practiceDate } from "@/features/booking/time";
import { googleCalendarUrl } from "@/features/appointments/google-calendar";

const responseSchema = z.object({
  status: z.enum(["requested", "confirmed", "cancelled", "completed", "no_show"]),
  startUtc: z.iso.datetime(),
  calendar: z.object({ endUtc: z.iso.datetime(), location: z.string().min(1) }).nullable().optional(),
});

export default function TrackBooking() {
  const [reference, setReference] = useState("");
  const [email, setEmail] = useState("");
  const [result, setResult] = useState<z.infer<typeof responseSchema>>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const fragment = window.location.hash.slice(1);
    if (!fragment) return;
    window.history.replaceState(null, "", window.location.pathname);
    if (!z.uuid().safeParse(fragment).success) return;
    const timer = window.setTimeout(() => setReference(fragment), 0);
    return () => window.clearTimeout(timer);
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    setResult(undefined);
    try {
      const response = await clinicalRequest("/api/booking/track", responseSchema, { reference, email });
      if (response.ok) setResult(response.data);
      else setError(response.code === "unavailable" ? copy.unavailable : copy.invalid);
    } finally {
      setBusy(false);
    }
  }

  const appointmentDate = result && practiceDate(result.startUtc, BOOKING_SETTINGS.timeZone);
  return <div className="manage-workspace">
    {!result && <form className="manage-status tracking-form" onSubmit={event => void submit(event)} aria-busy={busy}>
      <label className="clinical-field" htmlFor="booking-reference">{copy.reference}
        <input id="booking-reference" name="reference" autoComplete="off" required maxLength={36} disabled={busy} value={reference}
          onChange={event => setReference(event.target.value)} />
      </label>
      <label className="clinical-field" htmlFor="booking-email">{copy.email}
        <input id="booking-email" name="email" type="email" autoComplete="email" required maxLength={254} disabled={busy} value={email}
          onChange={event => setEmail(event.target.value)} />
      </label>
      {error && <p className="clinical-error" role="alert">{error}</p>}
      <div className="clinical-actions"><button type="submit" disabled={busy}>{busy ? copy.checking : copy.submit}</button></div>
      <p className="manage-note">{copy.privacy}</p>
    </form>}
    {result && appointmentDate && <section className="manage-summary" aria-live="polite">
      <p className="manage-kicker">{copy.resultHeading}</p>
      <h2>{copy.statuses[result.status]}</h2>
      <p><strong>{copy.scheduled}:</strong> {formatDay(appointmentDate, BOOKING_SETTINGS.timeZone, "en-US")} · {formatTime(result.startUtc, BOOKING_SETTINGS.timeZone, "en-US")}</p>
      <p className="manage-note">{copy.privacy}</p>
      {result.status === "confirmed" && result.calendar && <>
        <div className="clinical-actions">
          <a className="clinical-button calendar-add-link" href={googleCalendarUrl({
            startUtc: result.startUtc, endUtc: result.calendar.endUtc, timeZone: BOOKING_SETTINGS.timeZone, location: result.calendar.location,
          })} target="_blank" rel="noopener noreferrer">{copy.addToGoogleCalendar}</a>
        </div>
        <p className="manage-note">{copy.googleCalendarReminders}</p>
      </>}
      {result.status === "confirmed" && !result.calendar && <p className="manage-note" role="status">{copy.calendarUnavailable}</p>}
      <button className="clinical-text-button" type="button" onClick={() => setResult(undefined)}>{copy.another}</button>
    </section>}
    <Link className="manage-link" href="/contact">{copy.notFoundLink}</Link>
  </div>;
}
