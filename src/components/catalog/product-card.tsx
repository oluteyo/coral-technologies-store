import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { cardSpecs } from "@/lib/catalog/card-specs";
import { availabilityLabels, availabilityOf, conditionLabel, discountPercent, formatKes } from "@/lib/catalog/format";
import type { ProductCardData } from "@/server/catalog";
import { WishlistButton } from "@/components/wishlist/wishlist-button";
import { ProductImage } from "./product-image";
import { Rail } from "./rail";

/**
 * A product in a grid or rail. Every card has the same proportions: a 1:1
 * photo well on a soft neutral background, then brand, name (two lines at
 * most), a one-line summary of the key specifications for its kind of
 * product, warranty (only when the shop has entered one), price and stock.
 *
 * The whole card opens the product page; the heart saves it to the
 * wishlist without opening it.
 */
export function ProductCard({ product, priority = false }: { product: ProductCardData; priority?: boolean }) {
  const availability = availabilityOf(product.stockQuantity);
  const discount = discountPercent(product.priceKes, product.compareAtPriceKes);
  const specs = cardSpecs(product);
  const condition = conditionLabel(product.condition);
  const href = `/product/${product.slug}`;
  const warranty = product.warranty?.trim();

  return (
    <article className="group relative flex h-full flex-col rounded-xl border border-line bg-surface transition-[border-color,box-shadow] duration-200 hover:border-brand-navy/30 hover:shadow-[var(--shadow-lift)]">
      <div className="relative aspect-square overflow-hidden rounded-t-xl bg-paper">
        <ProductImage
          baseUrl={product.image?.baseUrl}
          publicId={product.image?.publicId}
          alt={product.image?.alt ?? product.name}
          sizes="(min-width: 1280px) 290px, (min-width: 768px) 33vw, 50vw"
          priority={priority}
          kind={product.category.kind}
          className="p-4 mix-blend-multiply transition-transform duration-300 group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100 sm:p-6"
        />
        <div className="absolute top-2.5 left-2.5 flex max-w-[calc(100%-3.5rem)] flex-col items-start gap-1">
          {condition ? (
            <span className="rounded-full bg-white px-2.5 py-0.5 text-[0.7rem] font-semibold text-brand-navy ring-1 ring-line">
              {condition}
            </span>
          ) : null}
          {product.isSample ? (
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[0.7rem] font-semibold text-amber-900">Sample listing</span>
          ) : null}
        </div>
        {/* Above the card-wide link (z-10), so it saves instead of opening the product. */}
        <div className="absolute top-2 right-2 z-10">
          <WishlistButton productId={product.id} productName={product.name} />
        </div>
      </div>

      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <p className="truncate text-[0.7rem] font-semibold tracking-[0.08em] text-ink-subtle uppercase">{product.brand}</p>
        <h3 className="mt-1 line-clamp-2 min-h-[2.5rem] text-sm leading-5 font-semibold text-brand-navy sm:min-h-[2.75rem] sm:text-[0.95rem] sm:leading-snug">
          {/* The link covers the whole card, so the entire card is tappable. */}
          <Link
            prefetch
            href={href}
            className="after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-brand-blue"
          >
            {product.name}
          </Link>
        </h3>

        {specs.length ? (
          <ul className="mt-1.5 line-clamp-2 text-xs leading-[1.1rem] text-ink-muted" aria-label="Key details">
            {specs.map((s) => (
              <li key={s.key} title={s.label} className="inline after:mx-1 after:content-['·'] last:after:content-none">
                {s.text}
              </li>
            ))}
          </ul>
        ) : null}

        <div className="mt-auto pt-3">
          {warranty ? (
            <p className="mb-2 flex items-center gap-1.5 text-xs text-ink-muted">
              <ShieldCheck className="size-3.5 shrink-0 text-brand-blue" aria-hidden="true" />
              <span className="truncate">{warranty}</span>
            </p>
          ) : null}
          <p className="tabular flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="text-base font-extrabold text-brand-navy-deep sm:text-lg">{formatKes(product.priceKes)}</span>
            {discount && product.compareAtPriceKes ? (
              <>
                <s className="text-xs text-ink-subtle">{formatKes(product.compareAtPriceKes)}</s>
                <span className="rounded bg-brand-red-soft px-1.5 py-0.5 text-[0.7rem] font-bold text-brand-red">−{discount}%</span>
              </>
            ) : null}
          </p>
          <p
            className={`mt-1 flex items-center gap-1.5 text-xs font-medium ${
              availability === "out_of_stock" ? "text-ink-subtle" : availability === "low_stock" ? "text-amber-700" : "text-whatsapp"
            }`}
          >
            <span
              aria-hidden="true"
              className={`size-1.5 rounded-full ${availability === "out_of_stock" ? "bg-ink-subtle" : availability === "low_stock" ? "bg-amber-600" : "bg-whatsapp"}`}
            />
            {availabilityLabels[availability]}
          </p>
        </div>
      </div>
    </article>
  );
}

export function ProductGrid({ products }: { products: ProductCardData[] }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
      {products.map((p, i) => (
        <li key={p.id}>
          <ProductCard product={p} priority={i < 4} />
        </li>
      ))}
    </ul>
  );
}

/** A sideways-scrolling row of cards (homepage, related products). */
export function ProductRail({ products, label }: { products: ProductCardData[]; label: string }) {
  return (
    <Rail
      label={label}
      className="-mx-4 auto-cols-[minmax(10.5rem,46%)] gap-3 px-4 pb-2 sm:mx-0 sm:auto-cols-[minmax(13rem,31%)] sm:gap-4 sm:px-0 lg:auto-cols-[calc((100%-3*1rem)/4)] xl:auto-cols-[calc((100%-4*1rem)/5)]"
    >
      {products.map((p) => (
        <li key={p.id} className="min-w-0 py-1">
          <ProductCard product={p} />
        </li>
      ))}
    </Rail>
  );
}
