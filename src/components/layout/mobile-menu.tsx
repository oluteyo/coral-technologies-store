"use client";

import Link from "next/link";
import { useRef } from "react";
import { ChevronDown, Heart, Menu, Moon, Phone, Sun, User, X } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";
import { toggleTheme, useTheme } from "@/lib/theme/store";
import type { MenuDepartment } from "./menu-data";
import { companyNav, legalNav, supportNav } from "./nav-links";
import { SearchForm } from "./search-form";

/**
 * Slide-in menu for phones and tablets, built on the native <dialog>
 * element so focus trapping and the Escape key work without extra code.
 * Each department opens in place to show its sections and brands.
 */
export function MobileMenu({
  phoneDisplay,
  phoneE164,
  whatsappUrl,
  departments,
  light = false,
}: {
  phoneDisplay: string;
  phoneE164: string;
  whatsappUrl: string;
  departments: MenuDepartment[];
  /** The trigger sits directly on the burgundy/orange header, so make it white there. */
  light?: boolean;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  // Tapping any link in the menu closes it as the new page opens.
  const close = () => dialogRef.current?.close();
  const row = "flex min-h-12 items-center rounded-lg px-3 font-medium text-ink hover:bg-mist";
  const theme = useTheme();

  return (
    <>
      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        className={`flex size-11 items-center justify-center rounded-full lg:hidden ${light ? "text-white hover:bg-white/15" : "text-ink hover:bg-mist"}`}
        aria-label="Open menu"
      >
        <Menu className="size-6" aria-hidden="true" />
      </button>

      <dialog
        ref={dialogRef}
        aria-label="Menu"
        onClick={(e) => {
          // Clicking the dimmed backdrop (the dialog itself) closes it.
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
        className="drawer m-0 mr-auto h-dvh max-h-dvh w-[min(24rem,90vw)] max-w-none bg-surface p-0 text-ink backdrop:bg-brand-navy-deep/60"
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <span className="font-wide font-bold text-ink">Menu</span>
            <button
              type="button"
              onClick={close}
              className="flex size-11 items-center justify-center rounded-full hover:bg-mist"
              aria-label="Close menu"
            >
              <X className="size-6" aria-hidden="true" />
            </button>
          </div>

          <div className="border-b border-line p-4" onSubmit={close}>
            <SearchForm id="drawer-search" />
          </div>

          <nav aria-label="Mobile" className="flex-1 overflow-y-auto px-2 py-3">
            <p className="px-3 pb-1 text-xs font-semibold tracking-[0.12em] text-ink-subtle uppercase">Shop</p>
            <ul>
              <li>
                <Link prefetch href="/shop" onClick={close} className={row}>
                  All products
                </Link>
              </li>
              {departments.map((d) => (
                <li key={d.slug}>
                  <details className="group">
                    <summary className={`${row} cursor-pointer list-none justify-between [&::-webkit-details-marker]:hidden`}>
                      {d.name}
                      <ChevronDown className="size-4 text-ink-subtle transition-transform group-open:rotate-180" aria-hidden="true" />
                    </summary>
                    <div className="mb-2 ml-3 border-l border-line pl-3">
                      <Link prefetch href={d.href} onClick={close} className="flex min-h-11 items-center px-2 text-sm font-semibold text-brand-blue">
                        Shop all {d.name.toLowerCase().replace(/^all-in-one/, "All-in-One")}
                      </Link>
                      <ul>
                        {d.subs.map((s) => (
                          <li key={s.href}>
                            <Link prefetch href={s.href} onClick={close} className="flex min-h-11 items-center px-2 text-sm text-ink">
                              {s.name}
                            </Link>
                          </li>
                        ))}
                      </ul>
                      <p className="mt-2 px-2 text-xs font-semibold text-ink-subtle">Brands</p>
                      <ul className="flex flex-wrap gap-1.5 px-2 py-2">
                        {d.brands.map((b) => (
                          <li key={b.href}>
                            <Link href={b.href} onClick={close} className="block rounded-full border border-line px-3 py-1.5 text-sm text-ink">
                              {b.name}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </details>
                </li>
              ))}
              <li>
                <Link prefetch href="/brands" onClick={close} className={row}>
                  All brands
                </Link>
              </li>
            </ul>

            <p className="mt-4 px-3 pb-1 text-xs font-semibold tracking-[0.12em] text-ink-subtle uppercase">Your account</p>
            <ul>
              <li>
                <Link href="/account" onClick={close} className={`${row} gap-3`}>
                  <User className="size-4" aria-hidden="true" /> Account and orders
                </Link>
              </li>
              <li>
                <Link href="/wishlist" onClick={close} className={`${row} gap-3`}>
                  <Heart className="size-4" aria-hidden="true" /> Wishlist
                </Link>
              </li>
              {theme !== null ? (
                <li>
                  <button type="button" onClick={toggleTheme} className={`${row} w-full gap-3`}>
                    {theme === "dark" ? <Sun className="size-4" aria-hidden="true" /> : <Moon className="size-4" aria-hidden="true" />}
                    {theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
                  </button>
                </li>
              ) : null}
            </ul>

            <p className="mt-4 px-3 pb-1 text-xs font-semibold tracking-[0.12em] text-ink-subtle uppercase">Help and Coral Technologies</p>
            <ul>
              {[...supportNav, ...companyNav, ...legalNav].map((l) => (
                <li key={l.href + l.label}>
                  <Link prefetch href={l.href} onClick={close} className={row}>
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="grid gap-2 border-t border-line p-4">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-12 items-center justify-center gap-2 rounded-full bg-whatsapp font-semibold text-white"
            >
              <WhatsAppIcon /> Chat on WhatsApp
            </a>
            <a
              href={`tel:${phoneE164}`}
              className="flex h-12 items-center justify-center gap-2 rounded-full border border-line font-semibold text-ink"
            >
              <Phone className="size-4" aria-hidden="true" /> Call {phoneDisplay}
            </a>
          </div>
        </div>
      </dialog>
    </>
  );
}
