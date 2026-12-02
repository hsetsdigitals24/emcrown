// Client review: show the exact physician and UTC slot that will be submitted.
import BookingChallenge from "@/features/appointments/BookingChallenge";
import { BOOKING_SETTINGS } from "@/config/booking";
import { CLINICAL_COPY as c } from "@/config/clinical";
import type { BookingCopy } from "@/config/booking-copy";
import { formatDay, formatTime, practiceDate } from "@/features/booking/time";
import { physicianName } from "@/lib/physician-name";
import type { BookingDetails } from "@/types/booking";
import type { AvailabilitySlot, PublicPhysician } from "@/types/clinical";
import type { PracticeLocation } from "@/types/public";

export default function LiveBookingReview({ selected, providers, location, typeId, details, challenge, siteKey, nonce, onToken, blocked, copy }: {
  selected?: AvailabilitySlot; providers: PublicPhysician[]; location: PracticeLocation; typeId: string;
  details: BookingDetails; challenge: number; siteKey: string; nonce?: string; onToken: (token: string) => void; blocked: boolean;
  copy: BookingCopy;
}) {
  const physician = providers.find(provider => provider.id === selected?.physicianId);
  const { timeZone, locale } = BOOKING_SETTINGS;
  const start = selected?.startUtc;
  const times = start ? formatDay(practiceDate(start, timeZone), timeZone, locale) + " " + formatTime(start, timeZone, locale) + " (" + timeZone + ")" : c.noTimes;
  const lines = [
    [c.type, BOOKING_SETTINGS.types.find(type => type.id === typeId)?.label], [c.provider, physician ? physicianName(physician) : c.noTimes],
    [c.location, location.label + "\n" + location.address], [c.patient, details.name], [c.contact, details.email + "\n" + details.phone],
    [c.birth, details.dateOfBirth], [c.reason, details.reason], [c.start, times],
  ];
  return <div className="space-y-6">
    <dl className="booking-summary">{lines.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    {!blocked && <BookingChallenge key={challenge} siteKey={siteKey} nonce={nonce} onToken={onToken} copy={copy.securityCheck} />}
  </div>;
}
