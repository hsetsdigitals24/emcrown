// Client time combobox: keyboard and touch choose only times supplied by the server.
"use client";
import { useEffect, useId, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { BOOKING_SETTINGS } from "@/config/booking";
import type { BookingCopy } from "@/config/booking-copy";
import { searchTimeOptions } from "@/features/appointments/time-search";

export type TimeOption = { id: string; label: string; provider: string; minutes: number; utc: string };
const subscribe = () => () => {};
const browserZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

export default function AvailableTimeInput({ options, value, onChange, copy }: {
  options: TimeOption[]; value: string; onChange: (value: string) => void; copy: BookingCopy;
}) {
  const rootId = useId();
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeId, setActiveId] = useState("");
  const zone = useSyncExternalStore(subscribe, browserZone, () => "");
  const selected = options.find(option => option.id === value);
  const results = searchTimeOptions(options, selected ? "" : query);
  const activeIndex = results.options.findIndex(option => option.id === activeId);
  const expanded = open && results.options.length > 0;
  const fieldId = rootId + "-field";
  const listId = rootId + "-options";
  const messageId = rootId + "-message";
  const picker = copy.timePicker;

  useEffect(() => {
    if (expanded && activeIndex >= 0) list.current?.children[activeIndex]?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, expanded]);

  function choose(option: TimeOption) {
    onChange(option.id);
    setQuery("");
    setOpen(false);
    setActiveId("");
  }

  function navigate(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape" && open) { event.preventDefault(); setOpen(false); setActiveId(""); return; }
    if (event.key === "Enter") {
      event.preventDefault();
      const target = results.options[activeIndex] ?? (results.kind === "matches" && results.options.length === 1 ? results.options[0] : undefined);
      if (open && target) choose(target);
      return;
    }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    setOpen(true);
    const offset = event.key === "ArrowDown" ? 1 : -1;
    const last = results.options.length - 1;
    const next = activeIndex < 0 ? (offset === 1 ? 0 : last) : Math.max(0, Math.min(last, activeIndex + offset));
    setActiveId(results.options[next]?.id ?? "");
  }

  const noMatch = results.kind === "unavailable";
  const badFormat = results.kind === "invalid";
  const message = badFormat ? picker.badFormat : noMatch ? picker.noMatch : "";
  const local = selected && zone && zone !== BOOKING_SETTINGS.timeZone
    ? new Intl.DateTimeFormat(BOOKING_SETTINGS.locale, { timeZone: zone, weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short" }).format(new Date(selected.utc))
    : "";

  return <div className="live-time-picker" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) { setOpen(false); setActiveId(""); } }}>
    <label htmlFor={fieldId}>{copy.times}</label>
    <div className="live-time-control">
      <input ref={input} id={fieldId} type="text" role="combobox" autoComplete="off" spellCheck={false} maxLength={16}
        value={selected?.label ?? query} placeholder={picker.placeholder} aria-autocomplete="list" aria-expanded={expanded}
        aria-controls={listId} aria-activedescendant={expanded && activeIndex >= 0 ? listId + "-" + activeIndex : undefined}
        aria-describedby={messageId} aria-invalid={Boolean(message) || undefined}
        onFocus={() => { if (selected) input.current?.select(); setOpen(true); }}
        onChange={event => { onChange(""); setQuery(event.target.value); setActiveId(""); setOpen(true); }} onKeyDown={navigate} />
      <button type="button" aria-label={picker.showTimes} aria-controls={listId} aria-expanded={expanded}
        onClick={() => { if (!open) input.current?.focus(); setOpen(!open); setActiveId(""); }}>
        <span aria-hidden="true">⌄</span>
      </button>
    </div>
    <p id={messageId} className="live-time-message" role="status">{message}</p>
    {expanded && noMatch && <p className="live-time-suggestions">{picker.alternatives}</p>}
    <ul id={listId} ref={list} role="listbox" aria-label={noMatch ? picker.alternatives : picker.showTimes} hidden={!expanded}>
      {expanded && results.options.map((option, index) => <li key={option.id} id={listId + "-" + index} role="option"
        aria-selected={option.id === (activeIndex >= 0 ? activeId : value)} onMouseDown={event => event.preventDefault()} onClick={() => choose(option)}>
        <span>{option.label}</span>{option.provider && <small>{option.provider}</small>}
      </li>)}
    </ul>
    {selected && (selected.provider || local) && <div className="live-time-selection">
      {selected.provider && <p>{selected.provider}</p>}{local && <p>{picker.localTime}<br /><strong>{local}</strong></p>}
    </div>}
  </div>;
}
