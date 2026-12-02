// Shared visit labels use the practice time zone for both dates and times.
import { BOOKING_SETTINGS } from "@/config/booking";
import { formatDay, formatTime, practiceDate } from "@/features/booking/time";

export function appointmentTime(startUtc: string) {
  const zone = BOOKING_SETTINGS.timeZone;
  return {
    day: formatDay(practiceDate(startUtc, zone), zone, "en-US"),
    time: formatTime(startUtc, zone, "en-US"),
  };
}

export function slotLabel(slot: { startUtc: string; physicianId: string }, providers: Array<{ id: string; fullName: string }>) {
  const { day, time } = appointmentTime(slot.startUtc);
  const provider = providers.find(item => item.id === slot.physicianId);
  return [day, time, provider?.fullName].filter(Boolean).join(" · ");
}
