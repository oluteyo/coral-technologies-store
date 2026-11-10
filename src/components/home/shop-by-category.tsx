import Link from "next/link";
import { Briefcase, Gamepad2, Headphones, Monitor, MonitorSmartphone, Mouse, Package, PcCase, Router, Smartphone, Speaker, Tablet, Tv, type LucideIcon } from "lucide-react";
import type { BrandSummary, NavCategory } from "@/server/catalog";
import { BrandGrid } from "@/components/catalog/brand-grid";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { categoryHref } from "@/config/catalog";

const icons: Record<string, LucideIcon> = {
  "business-laptops": Briefcase,
  "gaming-laptops": Gamepad2,
  desktops: PcCase,
  phones: Smartphone,
  tablets: Tablet,
  monitors: MonitorSmartphone,
  tvs: Tv,
  "sound-bars": Speaker,
  accessories: Mouse,
  "phone-accessories": Headphones,
  networking: Router,
  "other-electronics": Package,
};

export function ShopByCategory({ categories, brands }: { categories: NavCategory[]; brands: BrandSummary[] }) {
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
                <Link prefetch
                  href={categoryHref(c.slug)}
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

        <div className="mt-10 rounded-2xl bg-mist p-5 sm:p-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-wide text-lg font-bold text-brand-navy">Shop by brand</h3>
            <Link prefetch href="/brands" className="text-sm font-semibold text-brand-blue hover:underline">
              All brands
            </Link>
          </div>
          <div className="mt-4">
            <BrandGrid brands={brands} />
          </div>
        </div>
      </Container>
    </section>
  );
}
