"use client";

import { useState, type ReactNode } from "react";
import { Menu, X } from "lucide-react";

/**
 * On phones the admin menu folds behind a button; on desktop it is always
 * shown. Tapping a link in the menu closes it.
 */
export function AdminMenuToggle({ brand, children }: { brand: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="flex items-center justify-between px-4 py-3 lg:px-5 lg:py-5">
        {brand}
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls="admin-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          className="flex size-10 items-center justify-center rounded-lg hover:bg-white/10 lg:hidden"
        >
          {open ? <X className="size-6" aria-hidden="true" /> : <Menu className="size-6" aria-hidden="true" />}
        </button>
      </div>
      <div
        id="admin-menu"
        onClick={(e) => {
          if ((e.target as HTMLElement).closest("a")) setOpen(false);
        }}
        className={`${open ? "flex" : "hidden"} flex-1 flex-col lg:flex lg:min-h-0`}
      >
        {children}
      </div>
    </>
  );
}
