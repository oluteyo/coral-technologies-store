import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { cardSpecs } from "@/lib/catalog/card-specs";
import { availabilityLabels, availabilityOf, conditionLabel, discountPercent, formatKes } from "@/lib/catalog/format";
import type { ProductCardData } from "@/server/catalog";
import { WishlistButton } from "@/components/wishlist/wishlist-button";
import { CardActions } from "./card-actions";
import { ProductImage } from "./product-image";
import { QuickView } from "./quick-view";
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
export function ProductCard({ product, priority = false, whatsappNumber }: { product: ProductCardData; priority?: boolean; whatsappNumber?: string }) {
  const availability = availabilityOf(product.stockQuantity);
  const discount = discountPercent(product.priceKes, product.compareAtPriceKes);
  const specs = cardSpecs(product);
  const condition = conditionLabel(product.condition);
  const href = `/product/${product.slug}`;
  const warranty = product.warranty?.trim();
  const saving = discount && product.compareAtPriceKes ? product.compareAtPriceKes - product.priceKes : 0;

  return (
    <article className="group relative flex h-full flex-col">
      <div className="relative aspect-square overflow-hidden rounded-lg bg-tile">
        <ProductImage
          baseUrl={product.image?.baseUrl}
          publicId={product.image?.publicId}
          alt={product.image?.alt ?? product.name}
          sizes="(min-width: 1280px) 290px, (min-width: 768px) 33vw, 50vw"
          priority={priority}
          kind={product.category.kind}
          className="p-5 mix-blend-multiply transition-transform duration-500 group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100 sm:p-7"
        />
        <div className="absolute top-2.5 left-2.5 flex max-w-[calc(100%-3.5rem)] flex-col items-start gap-1">
          {discount ? <span className="rounded bg-brand-red-solid px-1.5 py-0.5 text-[0.7rem] font-bold text-white">−{discount}%</span> : null}
          {product.isSample ? (
            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[0.7rem] font-semibold text-amber-900 dark:bg-amber-950 dark:text-amber-300">Sample listing</span>
          ) : null}
        </div>
        {/* Above the card-wide link (z-10), so they act instead of opening the product. */}
        <div className="absolute top-2 right-2 z-10">
          <WishlistButton productId={product.id} productName={product.name} />
        </div>
        <QuickView
          product={{
            id: product.id,
            slug: product.slug,
            name: product.name,
            brand: product.brand,
            model: product.model,
            kind: product.category.kind,
            image: product.image,
            specs,
            condition,
            warranty: warranty || null,
            price: formatKes(product.priceKes),
            compareAt: discount && product.compareAtPriceKes ? formatKes(product.compareAtPriceKes) : null,
            availability: availabilityLabels[availability],
            stock: product.stockQuantity,
          }}
        />
      </div>

      <div className="flex flex-1 flex-col pt-3">
        <p className="truncate text-xs text-ink-subtle">
          {product.brand}
          {condition ? <span> · {condition}</span> : null}
        </p>
        <h3 className="mt-0.5 line-clamp-2 text-sm leading-5 font-bold text-ink sm:text-[0.95rem] sm:leading-snug">
          {/* The link covers the whole card, so the entire card is tappable. */}
          <Link
            prefetch
            href={href}
            className="after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-brand-blue"
          >
            {product.name}
          </Link>
        </h3>

        {specs.length ? (
          <ul className="mt-1 line-clamp-2 text-xs leading-[1.1rem] text-ink-muted" aria-label="Key details">
            {specs.map((s) => (
              <li key={s.key} title={s.label} className="inline after:mx-1 after:content-['·'] last:after:content-none">
                {s.text}
              </li>
            ))}
          </ul>
        ) : null}

        {/* Price/stock sits right under the specs now; the warranty line
            (below) comes after it, closer to the buttons it's really
            informing, instead of sitting above the price like a spec. */}
        <div className="mt-auto pt-2.5">
          <p className="tabular text-base font-extrabold text-ink sm:text-lg">{formatKes(product.priceKes)}</p>
          {saving && product.compareAtPriceKes ? (
            <p className="tabular text-xs text-ink-subtle">
              <s>{formatKes(product.compareAtPriceKes)}</s> <span className="font-semibold text-brand-red">Save {formatKes(saving)}</span>
            </p>
          ) : null}
          <p
            className={`mt-1 flex items-center gap-1.5 text-xs font-medium ${
              availability === "out_of_stock" ? "text-ink-subtle" : availability === "low_stock" ? "text-amber-700 dark:text-amber-400" : "text-whatsapp"
            }`}
          >
            <span
              aria-hidden="true"
              className={`size-1.5 rounded-full ${availability === "out_of_stock" ? "bg-ink-subtle" : availability === "low_stock" ? "bg-amber-600 dark:bg-amber-400" : "bg-whatsapp"}`}
            />
            {availabilityLabels[availability]}
          </p>
          {warranty ? (
            <p className="mt-1 flex items-center gap-1 text-xs text-ink-muted">
              <ShieldCheck className="size-3.5 shrink-0 text-brand-blue" aria-hidden="true" />
              <span className="truncate">{warranty}</span>
            </p>
          ) : null}
        </div>

        <CardActions
          productId={product.id}
          slug={product.slug}
          name={product.name}
          priceKes={product.priceKes}
          stockQuantity={product.stockQuantity}
          href={href}
          whatsappNumber={whatsappNumber}
        />
      </div>
    </article>
  );
}

export function ProductGrid({ products, whatsappNumber }: { products: ProductCardData[]; whatsappNumber?: string }) {
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 md:grid-cols-3 xl:grid-cols-4">
      {products.map((p, i) => (
        <li key={p.id}>
          <ProductCard product={p} priority={i < 4} whatsappNumber={whatsappNumber} />
        </li>
      ))}
    </ul>
  );
}

/** A sideways-scrolling row of cards (homepage, related products). */
export function ProductRail({ products, label, whatsappNumber, autoPlay }: { products: ProductCardData[]; label: string; whatsappNumber?: string; autoPlay?: boolean }) {
  return (
    <Rail
      label={label}
      autoPlay={autoPlay}
      className="-mx-4 auto-cols-[minmax(10.5rem,46%)] gap-3 px-4 pb-2 sm:gap-5 sm:mx-0 sm:auto-cols-[minmax(13rem,31%)] sm:gap-4 sm:px-0 lg:auto-cols-[calc((100%-3*1rem)/4)] xl:auto-cols-[calc((100%-4*1rem)/5)]"
    >
      {products.map((p) => (
        <li key={p.id} className="min-w-0 py-1">
          <ProductCard product={p} whatsappNumber={whatsappNumber} />
        </li>
      ))}
    </Rail>
  );
}
