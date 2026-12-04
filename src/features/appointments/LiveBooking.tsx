// Client visitor booking: four steps, server availability and encrypted server submission.
"use client";
import { useMemo, useRef, useState } from "react";
import { z } from "zod";
import Button from "@/components/ui/Button";
import Spinner from "@/components/ui/Spinner";
import BookingProgress from "@/features/booking/BookingProgress";
import BookingHeading from "@/features/booking/BookingHeading";
import ChoiceGroup from "@/features/booking/ChoiceGroup";
import LiveDateTimePicker from "@/features/appointments/LiveDateTimePicker";
import LiveBookingReview from "@/features/appointments/LiveBookingReview";
import { slotKey } from "@/features/appointments/time-options";
import { useLiveAvailability } from "@/features/appointments/useLiveAvailability";
import { physicianName } from "@/lib/physician-name";
import type { AvailabilitySlot, PublicPhysician } from "@/types/clinical";
import type { BookingDetails, BookingErrors, BookingStep } from "@/types/booking";
import { CLINICAL_COPY as c, CLINICAL_POLICY } from "@/config/clinical";
import type { BookingCopy } from "@/config/booking-copy";
import { BOOKING_REVIEW_COPY, LIVE_AVAILABILITY_POLICY, LIVE_BOOKING_COPY } from "@/config/live-booking";
import { BOOKING_SETTINGS } from "@/config/booking";
import type { PracticeLocation } from "@/types/public";
import { emptyDetails } from "@/features/booking/state";
import { validateDetails } from "@/features/booking/validation";
import { practiceDate } from "@/features/booking/time";
import ContactFields from "@/features/booking/ContactFields";
import { clinicalRequest } from "@/features/clinical/client";
import { BOOKING_TRACKING_COPY } from "@/config/booking-tracking";
import Link from "next/link";

export default function LiveBooking({ providers, initialSlots, location, siteKey, smsEnabled, nonce, reviewMode = false, initialPhysicianId, selectionUnavailable = false, copy = LIVE_BOOKING_COPY }: {
  copy?: BookingCopy; location: PracticeLocation; providers: PublicPhysician[]; initialSlots: AvailabilitySlot[];
  siteKey: string; smsEnabled: boolean; reviewMode?: boolean; nonce?: string; initialPhysicianId?: string; selectionUnavailable?: boolean;
}) {
  const [step, setStep] = useState<BookingStep>(0);
  const [typeId, setTypeId] = useState("");
  const [physicianId, setPhysicianId] = useState(providers.find(provider => provider.id === initialPhysicianId)?.id ?? "");
  const [date, setDate] = useState("");
  const [slotIndex, setSlotIndex] = useState("");
  const [details, setDetails] = useState<BookingDetails>(emptyDetails);
  const [errors, setErrors] = useState<BookingErrors>({});
  const [consent, setConsent] = useState(false);
  const [token, setToken] = useState("");
  const [challenge, setChallenge] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [review, setReview] = useState(false);
  const [done, setDone] = useState(false);
  const [bookingReference, setBookingReference] = useState("");
  const [retrySlot, setRetrySlot] = useState<AvailabilitySlot>();
  const submitting = useRef(false);
  const idempotency = useRef<string | null>(null);
  const { slots, status, refresh } = useLiveAvailability(initialSlots, step >= 2 && !done && !retrySlot);
  const today = practiceDate(new Date().toISOString(), BOOKING_SETTINGS.timeZone);
  const providerNames = useMemo(() => new Map(providers.map(provider => [provider.id, physicianName(provider)])), [providers]);
  const eligible = useMemo(() => slots.filter(slot => slot.typeId === typeId && slot.locationId === location.id
    && providerNames.has(slot.physicianId) && (!physicianId || slot.physicianId === physicianId)), [slots, typeId, location.id, providerNames, physicianId]);
  const selected = retrySlot ?? eligible.find(slot => slotKey(slot) === slotIndex);
  const lost = Boolean(slotIndex && !selected);
  const picker = copy.timePicker;
  const availabilityMessage = { idle: "", checking: picker.checking, updated: picker.refreshed, failed: picker.refreshFailed }[status];

  function goBack(nextStep: BookingStep) { setMessage(""); setToken(""); setReview(false); setStep(nextStep); }
  function chooseDate(next: string) { setDate(next); setSlotIndex(""); setMessage(""); }

  async function submit() {
    if (submitting.current || lost) return;
    setMessage("");
    if (step < 2) {
      if (step !== 0 || typeId) setStep((step + 1) as BookingStep);
      return;
    }
    if (!selected) return;
    if (step === 3) {
      const invalid = validateDetails(details, BOOKING_SETTINGS, new Date().toISOString());
      setErrors(invalid);
      if (Object.keys(invalid).length || !consent) { setMessage(copy.errorSummary); return; }
      if (!review) { setReview(true); return; }
      if (!token) return;
    }
    submitting.current = true;
    setBusy(true);
    try {
      if (step === 2) {
        const latest = await refresh();
        if (latest?.some(slot => slotKey(slot) === slotIndex)) setStep(3);
        return;
      }
      idempotency.current ??= crypto.randomUUID();
      const result = await clinicalRequest("/api/booking", z.object({ accepted: z.literal(true), reference: z.uuid() }), {
        slot: { physicianId: selected.physicianId, locationId: location.id, typeId, startUtc: selected.startUtc },
        patient: { ...details, privacyConsent: true, consentVersion: CLINICAL_POLICY.consentVersion },
        captcha: token, idempotencyKey: idempotency.current,
      }, AbortSignal.timeout(LIVE_AVAILABILITY_POLICY.submitTimeoutMs));
      setToken("");
      if (result.ok) { setBookingReference(result.data.reference); setDone(true); setRetrySlot(undefined); setDetails(emptyDetails()); return; }
      setChallenge(value => value + 1);
      if (result.code === "conflict") {
        idempotency.current = null;
        setRetrySlot(undefined);
        setSlotIndex("");
        goBack(2);
        setMessage(picker.lost);
        void refresh();
      } else {
        // A lost response can conceal a successful reservation. Retry that payload and key.
        if (result.code === "unavailable") setRetrySlot(selected);
        setMessage(result.code === "unavailable" || retrySlot ? picker.retryRequest : copy.confirmationError);
      }
    } finally { submitting.current = false; setBusy(false); }
  }

  const phase = done ? "complete" : review ? "review" : "editing";
  const headingCopy = reviewMode ? { ...copy, completionTitle: BOOKING_REVIEW_COPY.complete, completionHighlight: "", completionBody: BOOKING_REVIEW_COPY.completeBody } : copy;
  const actionLabel = review ? copy.confirm : step === 3 ? copy.review : copy.next;
  return <div className="booking-form-card live-booking-form">
    <BookingProgress step={step} copy={copy} disabled={busy || Boolean(retrySlot)} complete={done} onBack={goBack} />
    <BookingHeading state={{ step, phase }} copy={headingCopy} />
    {done && bookingReference && <section className="booking-reference" aria-live="polite">
      <h2>{BOOKING_TRACKING_COPY.reference}</h2>
      <p><code>{bookingReference}</code></p>
      <p>{BOOKING_TRACKING_COPY.referenceHelp}</p>
      <Link href={`${BOOKING_TRACKING_COPY.path}#${bookingReference}`}>{BOOKING_TRACKING_COPY.trackLink}</Link>
    </section>}
    {selectionUnavailable && <p role="status" className="booking-error-summary">{c.unavailablePhysician}</p>}
    {!done && <form onSubmit={event => { event.preventDefault(); void submit(); }} autoComplete="off" noValidate aria-labelledby="booking-step-heading" aria-busy={busy}>
      <fieldset disabled={busy} className="booking-fieldset">
        {message && <p role="alert" className="booking-error-summary">{message}</p>}
        {lost && <div className="booking-error-summary" role="status">
          <p>{picker.lost}</p>{step === 3 && <Button className="mt-3" onClick={() => goBack(2)}>{picker.changeTime}</Button>}
        </div>}
        <div key={step + "-" + phase} className="booking-step-content">
          {step === 0 && <ChoiceGroup name="appointmentType" legend={copy.steps[0].label}
            options={BOOKING_SETTINGS.types.filter(type => slots.some(slot => slot.typeId === type.id)).map(({ id, label }) => ({ id, label }))}
            value={typeId} onChange={value => { setTypeId(value); chooseDate(""); }} />}
          {step === 1 && <div className="space-y-6"><ChoiceGroup name="physician" legend={c.provider}
            options={[{ id: "", label: copy.firstAvailable, description: copy.firstAvailableDescription },
              ...providers.map(provider => ({ id: provider.id, label: physicianName(provider), description: provider.specialties }))]}
            value={physicianId} onChange={value => { setPhysicianId(value); chooseDate(""); }} />
            <dl className="booking-summary"><div><dt>{c.location}</dt><dd>{location.label}<br />{location.address}</dd></div></dl>
          </div>}
          {step === 2 && <div className="space-y-6">
            <LiveDateTimePicker slots={eligible} providerNames={providerNames} value={slotIndex} onChange={value => { setSlotIndex(value); setMessage(""); }}
              date={date} onDate={chooseDate} today={today} copy={copy} />
            <div className="live-availability-actions">
              <Button className="gap-2" disabled={status === "checking"} onClick={() => void refresh()}>
                {status === "checking" && <Spinner />}{picker.refresh}
              </Button>
              <p className="live-time-message" role="status">{availabilityMessage}</p>
            </div>
          </div>}
          {step === 3 && (review ? <LiveBookingReview selected={selected} providers={providers} location={location} typeId={typeId}
            details={details} challenge={challenge} siteKey={siteKey} nonce={nonce} onToken={setToken} blocked={lost} copy={copy} />
            : <div className="space-y-6">
              <ContactFields details={details} errors={errors} settings={BOOKING_SETTINGS} copy={copy} today={today} smsEnabled={smsEnabled} onChange={setDetails} />
              <label className="booking-consent"><input type="checkbox" required checked={consent} onChange={event => setConsent(event.target.checked)} /><span>{c.privacyConsent} <a className="underline" href="/privacy">{c.privacyLink}</a></span></label>
            </div>)}
        </div>
        {step === 0 && !slots.length && <p role="status" className="booking-error-summary">{c.noTimes}</p>}
        <div className="booking-actions">
          {step > 0 && !retrySlot && <Button onClick={() => goBack(review ? 3 : (step - 1) as BookingStep)}>{review ? copy.edit : copy.back}</Button>}
          {review && !retrySlot && !lost && <Button onClick={() => goBack(0)}>{copy.editAppointment}</Button>}
          <Button type="submit" className="gap-2" purpose={review ? "booking" : "primary"}
            disabled={busy || lost || (step === 0 && !typeId) || (step === 2 && !selected) || (review && !token)}>
            {busy && <Spinner />}{busy ? step === 2 ? picker.checking : copy.confirming : actionLabel}
          </Button>
        </div>
      </fieldset>
    </form>}
  </div>;
}
