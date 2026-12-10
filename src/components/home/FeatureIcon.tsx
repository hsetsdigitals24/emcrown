// Server-compatible Lucide line icons; decorative shapes carry no editable page copy.
import { CalendarCheck, Clock, HeartPulse, MapPin, ShieldCheck, Stethoscope, UsersRound, Activity, type LucideIcon } from "lucide-react";

const ICONS = {
  person: UsersRound, heart: HeartPulse, calendar: CalendarCheck, medical: Stethoscope,
  shield: ShieldCheck, clock: Clock, location: MapPin, pulse: Activity,
} satisfies Record<string, LucideIcon>;

export type FeatureIconKind = keyof typeof ICONS;
export default function FeatureIcon({ kind }: { kind: FeatureIconKind }) {
  const Icon = ICONS[kind];
  return <Icon className="reference-feature-icon" strokeWidth={1.25} aria-hidden="true" />;
}
