// Client date and time selection: display only current slots with the practice time zone.
"use client";
import { useMemo } from "react";
import BookingCalendar from "@/features/booking/BookingCalendar";
import AvailableTimePicker, { type TimeOption } from "@/features/appointments/AvailableTimePicker";
import { BUSINESS_HOURS } from "@/config/business-hours";
import { BOOKING_SETTINGS } from "@/config/booking";
import type { BookingCopy } from "@/config/booking-copy";
import { formatTime, practiceDate } from "@/features/booking/time";
import { clockMinutes, slotKey } from "@/features/appointments/time-options";
import type { AvailabilitySlot } from "@/types/clinical";

export default function LiveDateTimePicker({ slots, providerNames, value, onChange, date, onDate, today, copy }: {
  slots: AvailabilitySlot[]; providerNames: ReadonlyMap<string, string>; value: string; onChange: (value: string) => void;
  date: string; onDate: (date: string) => void; today: string; copy: BookingCopy;
}) {
  const { timeZone, locale } = BOOKING_SETTINGS;
  const byDate = useMemo(() => {
    const groups = new Map<string, AvailabilitySlot[]>();
    for (const slot of slots) {
      const key = practiceDate(slot.startUtc, timeZone);
      const group = groups.get(key);
      if (group) group.push(slot);
      else groups.set(key, [slot]);
    }
    return groups;
  }, [slots, timeZone]);
  const dates = [...byDate.keys()].sort();
  const activeDate = date || dates[0] || "";
  const options = useMemo(() => {
    const times = new Map<string, TimeOption>();
    for (const slot of byDate.get(activeDate) ?? []) {
      const id = slotKey(slot);
      // Preserve an explicit selection if several physicians can take the same time.
      const provider = providerNames.get(slot.physicianId) ?? "";
      if (times.has(slot.startUtc) && id !== value) continue;
      times.set(slot.startUtc, { id, provider, utc: slot.startUtc, label: formatTime(slot.startUtc, timeZone, locale), minutes: clockMinutes(slot.startUtc, timeZone) });
    }
    return [...times.values()].sort((a, b) => a.utc.localeCompare(b.utc));
  }, [activeDate, byDate, providerNames, value, timeZone, locale]);

  return <div className="live-date-time-picker">
    <p className="booking-hours">{BUSINESS_HOURS.label}<span>{copy.timeZone} {timeZone}</span></p>
    <div className="booking-date-time">
      <BookingCalendar dates={dates} value={byDate.has(activeDate) ? activeDate : ""} onChange={onDate}
        referenceDate={activeDate || today} timeZone={timeZone} locale={locale} label={copy.dates} />
      <div className="booking-time-panel">
        {options.length ? <AvailableTimePicker key={activeDate} options={options} value={value} copy={copy} onChange={next => {
          onDate(activeDate);
          onChange(next);
        }} /> : <p className="live-time-selection" role="status">{copy.unavailable}</p>}
      </div>
    </div>
  </div>;
}
