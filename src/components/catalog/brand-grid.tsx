import Link from "next/link";
import type { BrandSummary } from "@/server/catalog";

/**
 * Brand tiles: names set in type (not the manufacturers' logos, which are
 * their trademarks). Brands with laptops listed show how many; the others
 * lead to a page where the customer can ask for one on WhatsApp.
 */
export function BrandGrid({
  brands,
  hrefBase = "/brand",
  noun = "laptop",
}: {
  brands: BrandSummary[];
  /** "/brand" for laptop brands, "/phones" for phone brands. */
  hrefBase?: string;
  noun?: string;
}) {
  return (
    <ul className="grid grid-cols-2 gap-3 xs:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-6">
      {brands.map((b) => (
        <li key={b.slug}>
          <Link prefetch
            href={`${hrefBase}/${b.slug}`}
            className="flex h-24 flex-col items-center justify-center rounded-xl border border-line bg-surface px-2 text-center transition-colors hover:border-brand-blue sm:h-28"
          >
            <span className="font-wider text-lg leading-tight font-extrabold text-brand-navy sm:text-2xl">{b.name}</span>
            <span className={`mt-1 text-xs sm:text-sm ${b.count > 0 ? "text-ink-subtle" : "text-brand-blue"}`}>
              {b.count > 0 ? `${b.count} ${noun}${b.count === 1 ? "" : "s"}` : "Ask us"}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
