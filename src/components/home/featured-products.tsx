"use client";

import { useState } from "react";
import { ProductCard } from "@/components/catalog/product-card";
import { Container } from "@/components/ui/container";
import type { ProductCardData } from "@/server/catalog";

type Tab = "featured" | "best-sellers" | "latest";

/**
 * "Featured Products": the mockup's Featured / Best Sellers / Latest tabs
 * over a 5-column product grid. A tab with no real products behind it is
 * still shown (so the layout matches the reference), but falls back to the
 * next tab that does have products, so the section never renders empty.
 */
export function FeaturedProducts({
  featured,
  bestSellers,
  latest,
  whatsappNumber,
}: {
  featured: ProductCardData[];
  bestSellers: ProductCardData[];
  latest: ProductCardData[];
  whatsappNumber?: string;
}) {
  const lists: Record<Tab, ProductCardData[]> = { featured, "best-sellers": bestSellers, latest };
  const firstWithData = (Object.keys(lists) as Tab[]).find((t) => lists[t].length > 0) ?? "featured";
  const [tab, setTab] = useState<Tab>(firstWithData);

  if (featured.length === 0 && bestSellers.length === 0 && latest.length === 0) return null;

  const tabs: { id: Tab; label: string }[] = [
    { id: "featured", label: "Featured" },
    { id: "best-sellers", label: "Best Sellers" },
    { id: "latest", label: "Latest" },
  ];

  return (
    <section aria-labelledby="featured-products-heading" className="pt-12 sm:pt-16">
      <Container>
        <div className="flex flex-wrap items-end justify-between gap-4">
          {/* text-ink (not text-brand-navy): this heading sits on the page's own
              background, which flips dark, and brand-navy doesn't, so it would
              go near-invisible in dark mode. */}
          <h2 id="featured-products-heading" className="font-wider text-2xl font-extrabold text-ink sm:text-3xl">
            Featured Products
          </h2>
          <div role="tablist" aria-label="Product collection" className="flex gap-5 border-b border-line text-sm font-semibold">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={`-mb-px border-b-2 pb-2 transition-colors ${
                  tab === t.id ? "border-[#f26a1f] text-[#d9480f]" : "border-transparent text-ink-muted hover:text-ink"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6">
          {lists[tab].length ? (
            <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
              {lists[tab].slice(0, 10).map((p, i) => (
                <li key={p.id}>
                  <ProductCard product={p} priority={i < 5} whatsappNumber={whatsappNumber} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-8 text-sm text-ink-muted">Nothing in this list yet — check back soon.</p>
          )}
        </div>
      </Container>
    </section>
  );
}
