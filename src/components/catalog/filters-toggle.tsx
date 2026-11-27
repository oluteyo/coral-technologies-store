"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronDown, SlidersHorizontal, X } from "lucide-react";

export type QuickFilter = { key: string; label: string; active: number };

/**
 * The bar above the products: "All filters", a row of quick filter pills
 * (Brand, Price, RAM…) and, on the right, the result count and sort menu.
 *
 * Every button opens the same panel, sliding in from the right. A quick pill
 * opens it at that filter. Escape, the close button or tapping outside closes
 * it; applying the filters closes it while the results update in place.
 *
 * The filter form exists once on the page (the sort menu submits it too),
 * so the panel stays in the page while closed, just hidden.
 */
export function FiltersToggle({
  activeCount,
  quick,
  aside,
  children,
}: {
  activeCount: number;
  quick: QuickFilter[];
  aside: ReactNode;
  children: ReactNode;
}) {
  const [open, setOpen] = useState<false | string>(false);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const body = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open === false) return;
    // The button that opened the panel still has focus here; it gets it back on close.
    const openerEl = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const target = open ? body.current?.querySelector<HTMLElement>(`#facet-${CSS.escape(open)}`) : null;
    if (target && body.current) {
      body.current.scrollTop = target.offsetTop - 16;
      target.querySelector<HTMLElement>("input, a, summary")?.focus({ preventScroll: true });
    } else {
      if (body.current) body.current.scrollTop = 0;
      closeBtn.current?.focus();
    }
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
      openerEl?.focus();
    };
  }, [open]);

  const openAt = (key: string) => () => setOpen(key);

  return (
    <div>
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="rail -mx-4 auto-cols-max gap-2 px-4 md:mx-0 md:flex md:flex-wrap md:overflow-visible md:px-0">
          <button
            type="button"
            onClick={openAt("")}
            aria-expanded={open !== false}
            aria-controls="filters-body"
            className={`${pill(activeCount > 0)} gap-2`}
          >
            <SlidersHorizontal className="size-4" aria-hidden="true" />
            All filters
            {activeCount ? <span className="tabular rounded-full bg-white px-1.5 text-xs font-bold text-ink-fixed">{activeCount}</span> : null}
          </button>
          {quick.map((q) => (
            <button
              key={q.key}
              type="button"
              onClick={openAt(q.key)}
              aria-controls="filters-body"
              className={`${pill(q.active > 0)} gap-1.5`}
            >
              {q.label}
              {q.active ? <span className="tabular text-xs opacity-80">({q.active})</span> : null}
              <ChevronDown className="size-4 opacity-70" aria-hidden="true" />
            </button>
          ))}
        </div>
        {aside}
      </div>

      <div
        aria-hidden="true"
        onClick={() => setOpen(false)}
        className={`fixed inset-0 z-50 bg-ink-fixed/40 transition-opacity ${open !== false ? "opacity-100" : "pointer-events-none opacity-0"}`}
      />

      <div
        id="filters-body"
        role="dialog"
        aria-modal="true"
        aria-label="Filters"
        className={`fixed inset-y-0 right-0 z-50 flex w-[min(92vw,26rem)] flex-col bg-surface shadow-2xl transition-transform duration-200 motion-reduce:transition-none ${
          open !== false ? "translate-x-0" : "invisible translate-x-full"
        }`}
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-line px-5">
          <p className="font-wider text-lg font-extrabold text-ink">Filters</p>
          <button
            ref={closeBtn}
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close filters"
            className="flex size-11 items-center justify-center rounded-full text-ink hover:bg-mist"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
        <div ref={body} className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain" onSubmit={() => setOpen(false)}>
          {children}
        </div>
      </div>
    </div>
  );
}

const pill = (active: boolean) =>
  `flex h-10 items-center rounded-full border px-4 text-sm font-semibold whitespace-nowrap transition-colors ${
    active ? "border-ink-fixed bg-ink-fixed text-white" : "border-line bg-surface text-ink hover:border-ink"
  }`;
