// Shared presentation: Lucide line icons for workspace destinations and controls.
import {
  Activity, ArrowLeft, ArrowRight, ArrowUpRight, Bell, CalendarDays, Check, ChevronDown, Clock, Copy, Ellipsis, Eye,
  FileText, Inbox, KeyRound, LayoutGrid, ListFilter, Lock, LogOut, Mail, MapPin, Maximize2, Menu, Monitor, PanelsTopLeft,
  Pause, PenLine, Plus, Redo2, RefreshCw, Save, Search, ShieldCheck, SlidersHorizontal, Smartphone, Stethoscope, Tablet,
  TriangleAlert, Undo2, Upload, UserPlus, X, type LucideIcon,
} from "lucide-react";

const icons = {
  overview: LayoutGrid, calendar: CalendarDays, bell: Bell, physicians: Stethoscope, clock: Clock, inbox: Inbox,
  mail: Mail, check: Check, pause: Pause, filter: ListFilter, fileText: FileText, edit: PenLine, alert: TriangleAlert,
  undo: Undo2, redo: Redo2, save: Save, upload: Upload, more: Ellipsis, eye: Eye, fit: Maximize2, phone: Smartphone,
  tablet: Tablet, desktop: Monitor, sliders: SlidersHorizontal, search: Search, copy: Copy, website: PanelsTopLeft,
  location: MapPin, activity: Activity, shield: ShieldCheck, lock: Lock, key: KeyRound, userPlus: UserPlus,
  external: ArrowUpRight, arrow: ArrowRight, arrowLeft: ArrowLeft, chevronDown: ChevronDown, plus: Plus, menu: Menu,
  close: X, signOut: LogOut, refresh: RefreshCw,
} satisfies Record<string, LucideIcon>;

export type WorkspaceIconName = keyof typeof icons;

export default function WorkspaceIcon({ name, size = 20 }: { name: WorkspaceIconName; size?: number }) {
  const Icon = icons[name];
  return <Icon size={size} strokeWidth={1.75} aria-hidden="true" focusable="false" />;
}
