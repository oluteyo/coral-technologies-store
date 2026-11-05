import Link from "next/link";
import { Briefcase, Gamepad2, Monitor, Mouse, type LucideIcon } from "lucide-react";
import { brands } from "@/config/catalog";
import type { NavCategory } from "@/server/catalog";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";

const icons: Record<string, LucideIcon> = {
  "business-laptops": Briefcase,
  "gaming-laptops": Gamepad2,
  desktops: Monitor,
  accessories: Mouse,
};

export function ShopByCategory({ categories }: { categories: NavCategory[] }) {
  return (
    <section aria-labelledby="categories-heading" className="py-14 sm:py-20">
      <Container>
        <SectionHeading
          id="categories-heading"
          title="Shop by category"
          link={{ href: "/shop", label: "See all products" }}
        />

        <ul className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {categories.map((c) => {
            const Icon = icons[c.slug] ?? Monitor;
            return (
              <li key={c.slug}>
                <Link
                  href={`/category/${c.slug}`}
                  className="group flex h-full flex-col rounded-xl border border-line bg-surface p-4 transition-colors hover:border-brand-blue sm:p-6"
                >
                  <span className="flex size-11 items-center justify-center rounded-lg bg-brand-blue-soft text-brand-blue transition-colors group-hover:bg-brand-blue group-hover:text-white">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <span className="mt-4 font-wide font-bold text-brand-navy sm:text-lg">
                    {c.name}
                  </span>
                  <span className="mt-1 text-sm text-ink-muted">{c.blurb}</span>
                </Link>
              </li>
            );
          })}
        </ul>

        {/* Brands: names set in type, not the manufacturers' logos. */}
        <div className="mt-10 rounded-2xl bg-mist p-5 sm:p-8">
          <h3 className="font-wide text-lg font-bold text-brand-navy">Shop by brand</h3>
          <ul className="mt-4 grid grid-cols-3 gap-3 sm:gap-4">
            {brands.map((b) => (
              <li key={b.slug}>
                <Link
                  href={`/brand/${b.slug}`}
                  className="flex h-20 flex-col items-center justify-center rounded-xl border border-line bg-surface transition-colors hover:border-brand-blue sm:h-28"
                >
                  <span className="font-wider text-xl font-extrabold text-brand-navy sm:text-3xl">
                    {b.name}
                  </span>
                  <span className="mt-1 text-xs text-ink-subtle sm:text-sm">Laptops</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </section>
  );
}
