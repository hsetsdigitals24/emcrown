// Shared booking picker logic: group confirmed slots by practice wall time.
import type { AvailabilitySlot } from "@/types/clinical";

export function slotKey(slot: AvailabilitySlot) {
  return [slot.physicianId, slot.locationId, slot.typeId, slot.startUtc].join(":");
}

export function clockMinutes(utc: string, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
    .formatToParts(new Date(utc));
  return Number(parts.find(part => part.type === "hour")?.value) * 60 + Number(parts.find(part => part.type === "minute")?.value);
}

export function groupTimeOptions<T extends { minutes: number }>(options: T[]) {
  const groups = new Map<number, T[]>();
  for (const option of options) {
    const hour = Math.floor(option.minutes / 60);
    const existing = groups.get(hour);
    if (existing) existing.push(option);
    else groups.set(hour, [option]);
  }
  return groups;
}
