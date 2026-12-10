// Server-compatible decorative Lucide icons shared by the contact strip and footer.
import { Clock, Mail, MapPin, Phone, Printer, type LucideIcon } from "lucide-react";

const ICONS = { location: MapPin, phone: Phone, fax: Printer, clock: Clock, mail: Mail } satisfies Record<string, LucideIcon>;

export default function ContactIcon({ kind }: { kind: keyof typeof ICONS }) {
  const Icon = ICONS[kind];
  return <Icon className="footer-contact-icon" strokeWidth={1.75} aria-hidden="true" />;
}
