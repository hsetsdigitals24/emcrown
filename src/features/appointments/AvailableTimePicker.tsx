// Client time picker: native hour and minute controls offer only confirmed appointment times.
"use client";
import { useState, useSyncExternalStore } from "react";
import { BOOKING_SETTINGS } from "@/config/booking";
import type { BookingCopy } from "@/config/booking-copy";
import { groupTimeOptions } from "@/features/appointments/time-options";

export type TimeOption = { id: string; label: string; provider: string; minutes: number; utc: string };
const subscribe = () => () => {};
const browserZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

export default function AvailableTimePicker({ options, value, onChange, copy }: {
  options: TimeOption[]; value: string; onChange: (value: string) => void; copy: BookingCopy;
}) {
  const [chosenHour, setChosenHour] = useState<number>();
  const zone = useSyncExternalStore(subscribe, browserZone, () => "");
  const selected = options.find(option => option.id === value);
  const groups = groupTimeOptions(options);
  const hour = selected ? Math.floor(selected.minutes / 60) : chosenHour;
  const minutes = hour === undefined ? undefined : groups.get(hour);
  const picker = copy.timePicker;
  const { locale, timeZone } = BOOKING_SETTINGS;
  const hourLabel = new Intl.DateTimeFormat(locale, { timeZone, hour: "numeric" });
  const local = selected && zone && zone !== timeZone
    ? new Intl.DateTimeFormat(locale, { timeZone: zone, weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short" }).format(new Date(selected.utc))
    : "";

  return <fieldset className="live-time-picker">
    <legend>{copy.times}</legend>
    <div className="live-time-controls">
      <label>{picker.hour}
        <select value={minutes ? hour : ""} onChange={event => {
          setChosenHour(event.target.value === "" ? undefined : Number(event.target.value));
          onChange("");
        }}>
          <option value="">{picker.chooseHour}</option>
          {[...groups].map(([key, entries]) => <option key={key} value={key}>{hourLabel.format(new Date(entries[0].utc))}</option>)}
        </select>
      </label>
      <label>{picker.minute}
        <select value={selected?.id ?? ""} disabled={!minutes} onChange={event => onChange(event.target.value)}>
          <option value="">{picker.chooseMinute}</option>
          {minutes?.map(option => <option key={option.id} value={option.id}>{String(option.minutes % 60).padStart(2, "0")}</option>)}
        </select>
      </label>
    </div>
    {!minutes && <p className="live-time-message">{picker.minuteHelp}</p>}
    {selected && <div className="live-time-selection" role="status">
      <strong>{selected.label}</strong>{selected.provider && <p>{selected.provider}</p>}
      {local && <p>{picker.localTime}<br /><strong>{local}</strong></p>}
    </div>}
  </fieldset>;
}
