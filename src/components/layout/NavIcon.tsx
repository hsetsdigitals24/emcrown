// Server presentation: distinguish disclosure chevrons from destination arrows.
import { ArrowUpRight, ChevronDown } from "lucide-react";
export default function NavIcon({ dropdown = false }: { dropdown?: boolean }) {
  const Icon = dropdown ? ChevronDown : ArrowUpRight;
  return <Icon className={dropdown ? "nav-icon nav-chevron" : "nav-icon"} size={16} strokeWidth={1.75} aria-hidden="true" />;
}
