// Client island: open the profile card on mouse entry and let the summary toggle it natively.
"use client";
import type { ReactNode } from "react";

export default function AboutBiography({ children }: { children: ReactNode }) {
  return <details className="about-team-card" onPointerEnter={event => {
    if (event.pointerType === "mouse") event.currentTarget.open = true;
  }}>{children}</details>;
}
