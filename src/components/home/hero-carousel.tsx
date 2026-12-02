"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

export type Slide = { id: string; content: ReactNode };

/**
 * The homepage banner. One slide shows on its own; with more, it moves on
 * every 7 seconds (paused on hover, focus and for reduced motion), and has
 * previous/next buttons and dots. Swiping works on touch screens.
 */
export function HeroCarousel({ slides }: { slides: Slide[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touch = useRef<number | null>(null);
  const many = slides.length > 1;
  const go = useCallback((n: number) => setIndex((n + slides.length) % slides.length), [slides.length]);

  useEffect(() => {
    if (!many || paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => go(index + 1), 7000);
    return () => clearTimeout(t);
  }, [index, paused, many, go]);

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="Featured"
      className="relative"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touch.current === null) return;
        const dx = e.changedTouches[0].clientX - touch.current;
        if (Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1));
        touch.current = null;
      }}
    >
      <div className="overflow-hidden rounded-lg">
        <div className="flex transition-transform duration-500 ease-out motion-reduce:transition-none" style={{ transform: `translateX(-${index * 100}%)` }}>
          {slides.map((s, i) => (
            <div
              key={s.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${slides.length}`}
              aria-hidden={i !== index}
              inert={i !== index}
              className="w-full shrink-0"
            >
              {s.content}
            </div>
          ))}
        </div>
      </div>
      {many ? (
        <>
          <div className="absolute right-4 bottom-4 flex items-center gap-2">
            <button type="button" onClick={() => go(index - 1)} aria-label="Previous slide" className="flex size-9 items-center justify-center rounded-full bg-white text-ink-fixed shadow hover:bg-tile-hover">
              <ChevronLeft className="size-4" aria-hidden="true" />
            </button>
            <button type="button" onClick={() => go(index + 1)} aria-label="Next slide" className="flex size-9 items-center justify-center rounded-full bg-white text-ink-fixed shadow hover:bg-tile-hover">
              <ChevronRight className="size-4" aria-hidden="true" />
            </button>
          </div>
          <div className="mt-3 flex justify-center gap-1.5">
            {slides.map((s, i) => (
              <button
                key={s.id}
                type="button"
                onClick={() => go(i)}
                aria-label={`Show slide ${i + 1}`}
                aria-current={i === index}
                className={`h-1.5 rounded-full transition-all ${i === index ? "w-6 bg-ink" : "w-1.5 bg-fog hover:bg-ink-subtle"}`}
              />
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}

/** A slide's call-to-action buttons. */
export function SlideActions({ primary, secondary, light }: { primary?: { href: string; label: string }; secondary?: { href: string; label: string }; light?: boolean }) {
  return (
    <div className="mt-7 flex flex-wrap gap-3">
      {primary ? (
        <Link prefetch href={primary.href} className={`inline-flex h-12 items-center rounded-xl px-6 font-semibold ${light ? "bg-brand-red-solid text-white hover:bg-brand-red" : "bg-ink-fixed text-white hover:bg-brand-navy"}`}>
          {primary.label}
        </Link>
      ) : null}
      {secondary ? (
        <Link prefetch href={secondary.href} className={`inline-flex h-12 items-center rounded-xl border px-6 font-semibold ${light ? "border-brand-navy text-brand-navy hover:bg-brand-navy hover:text-white" : "border-ink-fixed text-ink-fixed hover:bg-tile-hover"}`}>
          {secondary.label}
        </Link>
      ) : null}
    </div>
  );
}
