"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronDown } from "lucide-react";
import { ProductImage } from "@/components/catalog/product-image";
import { kindIcons } from "@/components/catalog/kind-icons";
import type { MenuDepartment } from "./menu-data";

/**
 * The department bar with its mega menus (large screens).
 *
 * Each department name is a normal link to its page. Hovering it (with a
 * short delay, so passing the mouse across doesn't flash panels) or pressing
 * the small arrow beside it opens a panel with its sections, its brands and
 * a real product from it. Escape closes the panel and returns focus; moving
 * focus or the mouse out of the bar closes it too. Below the "lg" size the
 * bar becomes a row of chips that scrolls sideways (no panels on touch).
 */
export function MegaMenu({ departments }: { departments: MenuDepartment[] }) {
  // Reading the address waits for the page on pages that can't be built in
  // advance, so the bar renders straight away and adds the highlight after.
  return (
    <Suspense fallback={<MenuBar departments={departments} pathname="" />}>
      <MenuWithPath departments={departments} />
    </Suspense>
  );
}

function MenuWithPath({ departments }: { departments: MenuDepartment[] }) {
  return <MenuBar departments={departments} pathname={usePathname()} />;
}

function MenuBar({ departments, pathname }: { departments: MenuDepartment[]; pathname: string }) {
  // The open panel remembers the page it was opened on, so a new page closes it.
  const [state, setState] = useState<{ slug: string; path: string } | null>(null);
  const open = state && state.path === pathname ? state.slug : null;
  const setOpen = useCallback((slug: string | null) => setState(slug ? { slug, path: pathname } : null), [pathname]);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const navRef = useRef<HTMLElement>(null);

  const clear = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  const openSoon = (slug: string) => {
    clear();
    timer.current = setTimeout(() => setOpen(slug), open ? 0 : 140);
  };
  const closeSoon = () => {
    clear();
    timer.current = setTimeout(() => setOpen(null), 180);
  };
  const close = useCallback(() => {
    clear();
    setOpen(null);
  }, [setOpen]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const slug = open;
      close();
      navRef.current?.querySelector<HTMLButtonElement>(`[data-menu-toggle="${slug}"]`)?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, close]);

  const current = departments.find((d) => d.slug === open);
  const isActive = (href: string) => !!pathname && (pathname === href || pathname.startsWith(`${href}/`));

  return (
    <nav
      ref={navRef}
      aria-label="Departments"
      className="relative border-t border-line bg-surface"
      onMouseLeave={closeSoon}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) close();
      }}
    >
      <ul className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-2 py-1.5 [scrollbar-width:none] sm:px-4 lg:gap-3 lg:overflow-visible lg:px-6 lg:py-0 [&::-webkit-scrollbar]:hidden">
        <li className="shrink-0 lg:hidden">
          <Link
            href="/shop"
            className={chip(isActive("/shop"))}
            aria-current={pathname === "/shop" ? "page" : undefined}
          >
            All products
          </Link>
        </li>
        {departments.map((d) => {
          const expanded = open === d.slug;
          const Icon = kindIcons[d.kind];
          return (
            <li key={d.slug} className="flex shrink-0 items-center" onMouseEnter={() => openSoon(d.slug)}>
              <Link
                prefetch
                href={d.href}
                aria-current={pathname === d.href ? "page" : undefined}
                className={`${chip(isActive(d.href))} lg:gap-1.5 lg:rounded-none lg:border-b-2 lg:bg-transparent lg:px-2 lg:py-3.5 xl:px-3 ${
                  isActive(d.href) || expanded ? "lg:border-ink" : "lg:border-transparent"
                }`}
              >
                <span className="lg:hidden">{d.short}</span>
                {/* text-ink-subtle (not text-brand-navy): the bar's bg-surface flips
                    dark in dark mode, but brand-navy doesn't, so a fixed-dark icon
                    would nearly disappear against a dark bar. */}
                <Icon className="hidden size-4 text-ink-subtle lg:inline-block" aria-hidden="true" />
                <span className="hidden lg:inline">{d.slug === "all-in-one" ? "All-in-One" : d.name}</span>
              </Link>
              <button
                type="button"
                data-menu-toggle={d.slug}
                aria-expanded={expanded}
                aria-controls="mega-panel"
                aria-label={`${d.name} menu`}
                onClick={() => (expanded ? close() : setOpen(d.slug))}
                className="hidden size-6 items-center justify-center rounded text-ink-subtle hover:text-ink lg:flex"
              >
                <ChevronDown className={`size-3.5 transition-transform ${expanded ? "rotate-180" : ""}`} aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ul>

      {current ? (
        <div
          id="mega-panel"
          onMouseEnter={clear}
          className="menu-in absolute inset-x-0 top-full z-50 hidden border-t border-line bg-surface shadow-[0_24px_40px_-24px_rgb(17_19_24/0.35)] lg:block"
        >
          <div className="mx-auto grid max-w-7xl grid-cols-[1.4fr_0.8fr_1fr] gap-12 px-8 py-8">
            <div>
              <p className="text-sm font-bold text-ink">Shop by type</p>
              <ul className="mt-3 grid grid-cols-2 gap-x-8">
                {current.subs.map((s) => (
                  <li key={s.href}>
                    <Link prefetch href={s.href} onClick={close} className="block py-2 text-[0.95rem] text-ink-muted hover:text-ink hover:underline">
                      {s.name}
                    </Link>
                  </li>
                ))}
              </ul>
              <Link
                prefetch
                href={current.href}
                onClick={close}
                className="mt-5 inline-flex h-10 items-center gap-1.5 rounded-full bg-ink-fixed px-5 text-sm font-semibold text-white hover:bg-brand-navy"
              >
                Shop all {current.name.toLowerCase().replace(/^all-in-one/, "All-in-One")}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>

            <div>
              <p className="text-sm font-bold text-ink">Popular brands</p>
              <ul className="mt-3">
                {current.brands.map((b) => (
                  <li key={b.href}>
                    <Link href={b.href} onClick={close} className="block py-2 text-[0.95rem] text-ink-muted hover:text-ink hover:underline">
                      {b.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {current.photo || current.highlight?.image ? (
              <Link
                href={current.photo ? current.href : current.highlight!.href}
                onClick={close}
                className="group relative flex min-h-64 flex-col justify-end overflow-hidden rounded-lg bg-tile p-5"
              >
                <ProductImage
                  baseUrl={(current.photo ?? current.highlight!.image)!.baseUrl}
                  publicId={(current.photo ?? current.highlight!.image)!.publicId}
                  alt={current.photo ? current.photo.alt : (current.highlight!.image!.alt ?? current.highlight!.name)}
                  sizes="380px"
                  kind={current.kind}
                  className={`${current.photo ? "!object-cover" : "p-8 pb-24 mix-blend-multiply"} transition-transform duration-500 group-hover:scale-[1.03]`}
                />
                <span className="relative rounded-lg bg-white/95 p-3 backdrop-blur">
                  {current.photo ? (
                    <span className="block font-bold text-ink-fixed">Shop {current.name.toLowerCase().replace(/^all-in-one/, "All-in-One")}</span>
                  ) : (
                    <>
                      <span className="line-clamp-1 block text-sm font-semibold text-ink-fixed">{current.highlight!.name}</span>
                      <span className="tabular block text-sm font-bold text-ink-fixed">{current.highlight!.price}</span>
                    </>
                  )}
                </span>
              </Link>
            ) : (
              <div className="rounded-lg bg-mist p-6">
                <p className="font-bold text-ink">Looking for {current.noun === "all-in-one" ? "an all-in-one" : `a ${current.noun}`}?</p>
                <p className="mt-1.5 text-sm text-ink-muted">Tell us what you need on WhatsApp and we&apos;ll tell you what we can get.</p>
                <Link prefetch href={current.href} onClick={close} className="mt-4 inline-flex text-sm font-semibold text-ink underline">
                  Visit {current.name}
                </Link>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </nav>
  );
}

const chip = (active: boolean) =>
  `inline-flex items-center rounded-full px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors ${
    active ? "bg-ink-fixed text-white lg:bg-transparent lg:text-ink" : "text-ink hover:bg-mist lg:hover:bg-transparent lg:hover:underline"
  }`;
