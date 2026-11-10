"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { companyNav, type NavLink } from "./nav-links";

/**
 * The row of shop links under the header. On phones it scrolls sideways,
 * so every category stays one tap away without opening a menu.
 *
 * The current page is highlighted. Reading the URL is wrapped in Suspense
 * so pages Next.js can't build in advance (individual products) still
 * render the row immediately and add the highlight once the URL is known.
 */
export function CategoryNav({ shopLinks }: { shopLinks: NavLink[] }) {
  const links = [...shopLinks, companyNav[0]];
  return (
    <Suspense fallback={<CategoryNavList links={links} />}>
      <CategoryNavWithActive links={links} />
    </Suspense>
  );
}

function CategoryNavWithActive({ links }: { links: NavLink[] }) {
  return <CategoryNavList links={links} activePath={usePathname()} />;
}

function CategoryNavList({ links, activePath }: { links: NavLink[]; activePath?: string }) {
  return (
    <nav aria-label="Shop categories" className="border-t border-line bg-surface">
      <ul className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-2 py-1.5 [scrollbar-width:none] sm:px-4 lg:px-6 [&::-webkit-scrollbar]:hidden">
        {links.map((link) => {
          const active = activePath === link.href;
          return (
            <li key={link.href} className="shrink-0">
              <Link prefetch
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`block rounded-md px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors ${
                  active
                    ? "bg-brand-blue-soft text-brand-blue"
                    : "text-ink-muted hover:bg-mist hover:text-brand-navy"
                }`}
              >
                {link.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
