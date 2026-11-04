"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { companyNav, shopNav } from "./nav-links";

/**
 * The row of shop links under the header. On phones it scrolls sideways,
 * so every category stays one tap away without opening a menu.
 */
export function CategoryNav() {
  const pathname = usePathname();
  const links = [...shopNav, companyNav[0]];

  return (
    <nav aria-label="Shop categories" className="border-t border-line bg-surface">
      <ul className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-2 py-1.5 [scrollbar-width:none] sm:px-4 lg:px-6 [&::-webkit-scrollbar]:hidden">
        {links.map((link) => {
          const active = pathname === link.href;
          return (
            <li key={link.href} className="shrink-0">
              <Link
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
