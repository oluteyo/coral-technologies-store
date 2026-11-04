"use client";

import { useState, type ReactNode } from "react";
import { SlidersHorizontal } from "lucide-react";

/**
 * On phones the filters start folded behind a button so products show
 * first; on desktop (lg and up) they are always visible beside the grid.
 */
export function FiltersToggle({ activeCount, children }: { activeCount: number; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-xl border border-line bg-surface lg:border-0 lg:bg-transparent">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="filters-body"
        className="flex w-full items-center justify-between gap-2 p-4 font-semibold text-brand-navy lg:hidden"
      >
        <span className="flex items-center gap-2">
          <SlidersHorizontal className="size-4" aria-hidden="true" />
          Filters{activeCount ? ` (${activeCount})` : ""}
        </span>
        <span className="text-sm text-brand-blue">{open ? "Hide" : "Show"}</span>
      </button>
      <div id="filters-body" className={`${open ? "block" : "hidden"} lg:block`}>
        {children}
      </div>
    </div>
  );
}
