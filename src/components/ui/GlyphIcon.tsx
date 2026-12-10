// Shared inline icon: Lucide marks sized to the surrounding text, replacing typed arrow and symbol glyphs.
// The wrapping span keeps existing `... > span` styles (spacing, hover nudges, rotations) working.
import {
  ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, Check, ChevronLeft, ChevronRight, CircleAlert, Plus, RotateCcw, RotateCw, X,
  type LucideIcon,
} from "lucide-react";

const ICONS = {
  arrowRight: ArrowRight, arrowLeft: ArrowLeft, arrowDown: ArrowDown, external: ArrowUpRight, chevronLeft: ChevronLeft,
  chevronRight: ChevronRight, check: Check, close: X, plus: Plus, alert: CircleAlert, undo: RotateCcw, redo: RotateCw,
} satisfies Record<string, LucideIcon>;

export type GlyphIconName = keyof typeof ICONS;

export default function GlyphIcon({ name, className }: { name: GlyphIconName; className?: string }) {
  const Icon = ICONS[name];
  return <span aria-hidden="true" className={className ? `glyph-icon ${className}` : "glyph-icon"}>
    <Icon size="1.1em" strokeWidth={2} focusable="false" />
  </span>;
}
