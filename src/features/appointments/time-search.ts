// Shared booking picker logic: interpret typed wall times and search only confirmed slots.
import type { AvailabilitySlot } from "@/types/clinical";

export function slotKey(slot: AvailabilitySlot) {
  return [slot.physicianId, slot.locationId, slot.typeId, slot.startUtc].join(":");
}

export function clockMinutes(utc: string, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
    .formatToParts(new Date(utc));
  return Number(parts.find(part => part.type === "hour")?.value) * 60 + Number(parts.find(part => part.type === "minute")?.value);
}

function searchMinutes(query: string) {
  const normalized = query.toLowerCase().replace(/[.\s]/g, "");
  const match = /^(\d{1,2})(?::(\d{0,2})|(\d{2}))?([ap]m?)?$/.exec(normalized);
  if (!match) return null;
  const hour = Number(match[1]);
  const minutes = match[2] ?? match[3];
  const minute = minutes ? Number(minutes) : 0;
  const period = match[4];
  if (minute > 59 || hour > 23 || (period && (hour < 1 || hour > 12))) return null;
  const exact = period ? minutes === undefined || minutes.length === 2 : minutes?.length === 2;
  const hours = period ? [hour % 12 + (period[0] === "p" ? 12 : 0)]
    : !exact && hour >= 1 && hour <= 12 ? [hour, (hour + 12) % 24] : [hour];
  return { hours, minute, minutes, exact };
}

export function searchTimeOptions<T extends { minutes: number }>(options: T[], query: string) {
  if (!query.trim()) return { options, kind: "all" } as const;
  const time = searchMinutes(query);
  if (!time) return { options: [] as T[], kind: "invalid" } as const;
  const matches = options.filter(option => {
    if (!time.hours.includes(Math.floor(option.minutes / 60))) return false;
    if (time.exact) return option.minutes % 60 === time.minute;
    const minute = String(option.minutes % 60).padStart(2, "0");
    return minute.startsWith(time.minutes ?? "");
  });
  if (matches.length) return { options: matches, kind: "matches" } as const;
  const target = time.hours[0] * 60 + time.minute;
  const nearby = [...options].sort((a, b) => Math.abs(a.minutes - target) - Math.abs(b.minutes - target)).slice(0, 4);
  return { options: nearby, kind: "unavailable" } as const;
}
