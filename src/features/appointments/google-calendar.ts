// Client-safe Google Calendar template URL builder; it excludes patient identifiers and visit reasons.
import { SITE_FOOTER } from "@/config/site-shell";

type GoogleCalendarEvent = {
  startUtc: string;
  endUtc: string;
  timeZone: string;
  location: string;
};

function googleUtcStamp(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new RangeError("Calendar event time must be a valid date.");
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

export function googleCalendarUrl(event: GoogleCalendarEvent) {
  const start = new Date(event.startUtc);
  const end = new Date(event.endUtc);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
    throw new RangeError("Calendar event end time must follow its start time.");
  }
  if (!event.location.trim()) throw new RangeError("Calendar event location is required.");

  const query = new URLSearchParams({
    action: "TEMPLATE",
    text: `${SITE_FOOTER.practiceName} appointment`,
    dates: `${googleUtcStamp(event.startUtc)}/${googleUtcStamp(event.endUtc)}`,
    ctz: event.timeZone,
    location: event.location,
  });
  return `https://calendar.google.com/calendar/render?${query.toString()}`;
}
