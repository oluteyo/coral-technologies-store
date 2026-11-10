"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { SlidersHorizontal, X } from "lucide-react";

/**
 * Phones and tablets: a "Filters" button opens the filters in a panel that
 * slides in from the side, with its own scrolling and Apply / Clear at the
 * bottom. Escape, the close button or tapping outside closes it.
 * Desktop (lg and up): the same filters sit beside the products.
 *
 * The filter form exists once on the page (the sort menu submits it too),
 * so the same element is restyled rather than rendered twice.
 */
export function FiltersToggle({ activeCount, children }: { activeCount: number; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const openerEl = opener.current;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    // Desktop width: the panel is inline, so undo the phone-only state.
    const mq = window.matchMedia("(min-width: 64rem)");
    const onWide = () => mq.matches && setOpen(false);
    mq.addEventListener("change", onWide);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
      mq.removeEventListener("change", onWide);
      openerEl?.focus();
    };
  }, [open]);

  return (
    <div>
      <button
        ref={opener}
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={open}
        aria-controls="filters-body"
        className="flex h-12 w-full items-center justify-between gap-2 rounded-xl border border-line bg-surface px-4 font-semibold text-brand-navy hover:border-brand-blue lg:hidden"
      >
        <span className="flex items-center gap-2">
          <SlidersHorizontal className="size-4" aria-hidden="true" />
          Filters
          {activeCount ? (
            <span className="rounded-full bg-brand-blue px-2 py-0.5 text-xs font-bold text-white">{activeCount}</span>
          ) : null}
        </span>
        <span className="text-sm text-brand-blue">{activeCount ? "Change" : "Show"}</span>
      </button>

      {/* Backdrop (phones and tablets only). */}
      <div
        aria-hidden="true"
        onClick={() => setOpen(false)}
        className={`fixed inset-0 z-50 bg-brand-navy-deep/50 transition-opacity lg:hidden ${open ? "opacity-100" : "pointer-events-none opacity-0"}`}
      />

      <div
        id="filters-body"
        role={open ? "dialog" : undefined}
        aria-modal={open ? true : undefined}
        aria-label={open ? "Filters" : undefined}
        className={`fixed inset-y-0 left-0 z-50 flex w-[min(88vw,24rem)] flex-col bg-surface shadow-2xl transition-transform duration-200 motion-reduce:transition-none ${
          open ? "translate-x-0" : "invisible -translate-x-full"
        } lg:visible lg:static lg:z-auto lg:w-auto lg:translate-x-0 lg:bg-transparent lg:shadow-none`}
      >
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-line px-4 lg:hidden">
          <p className="flex items-center gap-2 font-wide font-bold text-brand-navy">
            <SlidersHorizontal className="size-4" aria-hidden="true" />
            Filters
          </p>
          <button
            ref={closeBtn}
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close filters"
            className="flex size-11 items-center justify-center rounded-lg text-brand-navy hover:bg-mist"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
        {/* Applying the filters closes the drawer while the results update. */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain lg:overflow-visible" onSubmit={() => setOpen(false)}>
          {children}
        </div>
      </div>
    </div>
  );
}
