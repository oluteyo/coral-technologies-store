"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * A sideways-scrolling list (pass <li> children) with previous/next buttons on larger screens.
 * On phones it is swiped; the buttons only appear where there is more to see.
 *
 * With `autoPlay`, it also advances itself every few seconds (Flash Deals
 * wants this; most rails don't ask for it) — paused on hover/touch/focus so
 * a shopper reading a card isn't fighting it, and skipped entirely for
 * prefers-reduced-motion, the same rule the hero carousel follows.
 */
export function Rail({ children, label, className = "", autoPlay = false }: { children: ReactNode; label: string; className?: string; autoPlay?: boolean }) {
  const ref = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () =>
      setEdges({ start: el.scrollLeft <= 4, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 });
    update();
    el.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      ro.disconnect();
    };
  }, []);

  const move = (dir: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * el.clientWidth * 0.9, behavior: reduce ? "auto" : "smooth" });
  };

  useEffect(() => {
    if (!autoPlay || paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      const el = ref.current;
      if (!el) return;
      // At the end, hop back to the start instead of stalling there.
      if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 4) {
        el.scrollTo({ left: 0, behavior: "smooth" });
      } else {
        el.scrollBy({ left: el.clientWidth * 0.9, behavior: "smooth" });
      }
    }, 3200);
    return () => window.clearInterval(id);
  }, [autoPlay, paused]);

  const button =
    "absolute top-[35%] z-20 hidden size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white text-ink-fixed shadow-[var(--shadow-lift)] ring-1 ring-line transition-opacity hover:ring-brand-navy disabled:pointer-events-none disabled:opacity-0 md:flex";

  return (
    <div
      className="relative"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
    >
      <ul ref={ref} aria-label={label} className={`rail scroll-px-4 sm:scroll-px-0 ${className}`}>
        {children}
      </ul>
      <button type="button" onClick={() => move(-1)} disabled={edges.start} aria-label={`Previous in ${label}`} className={`${button} -left-4`}>
        <ChevronLeft className="size-5" aria-hidden="true" />
      </button>
      <button type="button" onClick={() => move(1)} disabled={edges.end} aria-label={`More in ${label}`} className={`${button} -right-4`}>
        <ChevronRight className="size-5" aria-hidden="true" />
      </button>
    </div>
  );
}
