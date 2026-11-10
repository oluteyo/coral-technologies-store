"use client";

import Link from "next/link";
import { useRef } from "react";
import { Menu, Phone, X } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";
import { companyNav, legalNav, type NavLink } from "./nav-links";

/**
 * Slide-in menu for phones, built on the native <dialog> element so focus
 * trapping and the Escape key work without extra code.
 */
export function MobileMenu({
  phoneDisplay,
  phoneE164,
  whatsappUrl,
  shopLinks,
}: {
  phoneDisplay: string;
  phoneE164: string;
  whatsappUrl: string;
  shopLinks: NavLink[];
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  // Tapping any link in the menu closes it as the new page opens.
  const close = () => dialogRef.current?.close();

  return (
    <>
      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        className="flex size-11 items-center justify-center rounded-lg text-brand-navy hover:bg-mist lg:hidden"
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
        className="m-0 ml-auto h-dvh max-h-dvh w-[min(22rem,88vw)] max-w-none bg-surface p-0 text-ink backdrop:bg-brand-navy-deep/60"
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <span className="font-wide font-bold text-brand-navy">Menu</span>
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className="flex size-11 items-center justify-center rounded-lg hover:bg-mist"
              aria-label="Close menu"
            >
              <X className="size-6" aria-hidden="true" />
            </button>
          </div>

          <nav aria-label="Mobile" className="flex-1 overflow-y-auto px-2 py-3">
            <p className="px-3 pb-1 text-sm font-semibold text-ink-subtle">Shop</p>
            <ul>
              {shopLinks.map((l) => (
                <li key={l.href}>
                  <Link prefetch
                    href={l.href}
                    onClick={close}
                    className="block rounded-md px-3 py-2.5 font-medium text-brand-navy hover:bg-mist"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-4 px-3 pb-1 text-sm font-semibold text-ink-subtle">
              Coral Technologies
            </p>
            <ul>
              {[...companyNav, ...legalNav].map((l) => (
                <li key={l.href}>
                  <Link prefetch
                    href={l.href}
                    onClick={close}
                    className="block rounded-md px-3 py-2.5 font-medium text-brand-navy hover:bg-mist"
                  >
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
              className="flex h-12 items-center justify-center gap-2 rounded-lg bg-whatsapp font-semibold text-white"
            >
              <WhatsAppIcon /> Chat on WhatsApp
            </a>
            <a
              href={`tel:${phoneE164}`}
              className="flex h-12 items-center justify-center gap-2 rounded-lg border border-line font-semibold text-brand-navy"
            >
              <Phone className="size-4" aria-hidden="true" /> Call {phoneDisplay}
            </a>
          </div>
        </div>
      </dialog>
    </>
  );
}
