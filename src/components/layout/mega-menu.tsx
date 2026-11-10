"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronDown } from "lucide-react";
import { ProductImage } from "@/components/catalog/product-image";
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
      <ul className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-2 py-1.5 [scrollbar-width:none] sm:px-4 lg:justify-between lg:overflow-visible lg:px-6 lg:py-0 [&::-webkit-scrollbar]:hidden">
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
          return (
            <li key={d.slug} className="flex shrink-0 items-center" onMouseEnter={() => openSoon(d.slug)}>
              <Link
                prefetch
                href={d.href}
                aria-current={pathname === d.href ? "page" : undefined}
                className={`${chip(isActive(d.href))} lg:rounded-none lg:border-b-2 lg:bg-transparent lg:px-2 lg:py-3.5 xl:px-3 ${
                  isActive(d.href) || expanded ? "lg:border-brand-blue lg:text-brand-navy" : "lg:border-transparent"
                }`}
              >
                <span className="lg:hidden">{d.short}</span>
                <span className="hidden lg:inline">{d.slug === "all-in-one" ? "All-in-One" : d.name}</span>
              </Link>
              <button
                type="button"
                data-menu-toggle={d.slug}
                aria-expanded={expanded}
                aria-controls="mega-panel"
                aria-label={`${d.name} menu`}
                onClick={() => (expanded ? close() : setOpen(d.slug))}
                className="hidden size-6 items-center justify-center rounded text-ink-subtle hover:text-brand-navy lg:flex"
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
          className="menu-in absolute inset-x-0 top-full z-50 hidden border-t border-line bg-surface shadow-[var(--shadow-menu)] lg:block"
        >
          <div className="mx-auto grid max-w-7xl grid-cols-[1.3fr_1fr_1.1fr] gap-10 px-8 py-8">
            <div>
              <p className="text-xs font-semibold tracking-[0.12em] text-ink-subtle uppercase">Shop by type</p>
              <ul className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1">
                {current.subs.map((s) => (
                  <li key={s.href}>
                    <Link prefetch href={s.href} onClick={close} className="block rounded-md py-1.5 text-[0.95rem] text-brand-navy hover:text-brand-blue">
                      {s.name}
                    </Link>
                  </li>
                ))}
              </ul>
              <Link
                prefetch
                href={current.href}
                onClick={close}
                className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-blue hover:underline"
              >
                Shop all {current.name.toLowerCase().replace(/^all-in-one/, "All-in-One")}
                {current.count ? <span className="font-normal text-ink-subtle">({current.count})</span> : null}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>

            <div>
              <p className="text-xs font-semibold tracking-[0.12em] text-ink-subtle uppercase">Popular brands</p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {current.brands.map((b) => (
                  <li key={b.href}>
                    <Link
                      href={b.href}
                      onClick={close}
                      className="block rounded-full border border-line px-3.5 py-1.5 text-sm font-medium text-brand-navy hover:border-brand-navy"
                    >
                      {b.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {current.highlight ? (
              <Link
                href={current.highlight.href}
                onClick={close}
                className="group grid grid-cols-[7.5rem_1fr] items-center gap-4 rounded-xl bg-paper p-4 hover:bg-mist"
              >
                <span className="relative block aspect-square overflow-hidden rounded-lg bg-white">
                  <ProductImage
                    baseUrl={current.highlight.image?.baseUrl}
                    publicId={current.highlight.image?.publicId}
                    alt={current.highlight.image?.alt ?? current.highlight.name}
                    sizes="120px"
                    kind={current.kind}
                    compact
                    className="p-2"
                  />
                </span>
                <span>
                  <span className="text-xs font-semibold tracking-[0.12em] text-ink-subtle uppercase">Featured</span>
                  <span className="mt-1 line-clamp-2 block font-semibold text-brand-navy group-hover:text-brand-blue">
                    {current.highlight.name}
                  </span>
                  <span className="tabular mt-1 block font-bold text-brand-navy">{current.highlight.price}</span>
                </span>
              </Link>
            ) : (
              <div className="rounded-xl bg-paper p-5">
                <p className="font-semibold text-brand-navy">Looking for {current.noun === "all-in-one" ? "an all-in-one" : `a ${current.noun}`}?</p>
                <p className="mt-1 text-sm text-ink-muted">{current.blurb}. Tell us what you need on WhatsApp and we&apos;ll tell you what we can get.</p>
                <Link prefetch href={current.href} onClick={close} className="mt-3 inline-flex text-sm font-semibold text-brand-blue hover:underline">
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
  `block rounded-full px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors ${
    active ? "bg-brand-navy-deep text-white lg:bg-transparent lg:text-brand-navy" : "text-ink-muted hover:bg-mist hover:text-brand-navy lg:hover:bg-transparent"
  }`;
