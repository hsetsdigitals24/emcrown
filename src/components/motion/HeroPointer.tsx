// Client island: lets the hero artwork lean gently towards a mouse. Styles live in hero-motion.css.
"use client";
import { useEffect, useRef } from "react";

export default function HeroPointer() {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const hero = ref.current?.closest<HTMLElement>("[data-page-hero]");
    if (!hero) return;
    const lean = (x: number, y: number) => {
      hero.style.setProperty("--hero-lean-x", x.toFixed(3));
      hero.style.setProperty("--hero-lean-y", y.toFixed(3));
    };
    const follow = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const box = hero.getBoundingClientRect();
      // -1 to 1 from the centre of the hero.
      lean((event.clientX - box.left) / box.width * 2 - 1, (event.clientY - box.top) / box.height * 2 - 1);
    };
    const rest = () => lean(0, 0);
    hero.addEventListener("pointermove", follow, { passive: true });
    hero.addEventListener("pointerleave", rest);
    return () => {
      hero.removeEventListener("pointermove", follow);
      hero.removeEventListener("pointerleave", rest);
    };
  }, []);

  return <span ref={ref} hidden />;
}
