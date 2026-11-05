import Link from "next/link";
import {
  availabilityLabels,
  availabilityOf,
  conditionLabel,
  discountPercent,
  formatKes,
  formatStorage,
} from "@/lib/catalog/format";
import type { ProductCardData } from "@/server/catalog";
import { ProductImage } from "./product-image";

export function ProductCard({ product, priority = false }: { product: ProductCardData; priority?: boolean }) {
  const availability = availabilityOf(product.stockQuantity);
  const discount = discountPercent(product.priceKes, product.compareAtPriceKes);
  const specs = [
    product.processor,
    product.ramGb ? `${product.ramGb} GB RAM` : null,
    product.storageGb
      ? `${formatStorage(product.storageGb)}${product.storageType ? ` ${product.storageType}` : ""}`
      : null,
  ].filter(Boolean);

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-xl border border-line bg-surface transition-colors hover:border-brand-blue">
      <div className="relative aspect-[4/3] bg-white">
        <ProductImage
          baseUrl={product.image?.baseUrl}
          publicId={product.image?.publicId}
          alt={product.image?.alt ?? product.name}
          sizes="(min-width: 1280px) 290px, (min-width: 768px) 33vw, 50vw"
          priority={priority}
          className="p-3"
        />
        <div className="absolute top-2 left-2 flex flex-col items-start gap-1">
          {discount ? (
            <span className="rounded-md bg-brand-red px-2 py-0.5 text-xs font-bold text-white">
              Save {discount}%
            </span>
          ) : null}
          {product.isSample ? (
            <span className="rounded-md bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">
              Sample listing
            </span>
          ) : null}
        </div>
      </div>

      <div className="flex flex-1 flex-col border-t border-line p-3 sm:p-4">
        <p className="text-xs font-medium text-ink-subtle">
          {product.brand}{conditionLabel(product.condition) ? ` · ${conditionLabel(product.condition)}` : ""}
        </p>
        <h3 className="mt-1 font-semibold leading-snug text-brand-navy">
          {/* The link covers the whole card, so the entire card is tappable. */}
          <Link href={`/product/${product.slug}`} className="after:absolute after:inset-0">
            {product.name}
          </Link>
        </h3>
        {specs.length ? (
          <p className="mt-1 line-clamp-2 text-xs text-ink-muted sm:text-sm">{specs.join(", ")}</p>
        ) : null}

        <div className="mt-auto pt-3">
          <p className="tabular flex flex-wrap items-baseline gap-x-2">
            <span className="text-lg font-extrabold text-brand-navy">{formatKes(product.priceKes)}</span>
            {discount && product.compareAtPriceKes ? (
              <s className="text-sm text-ink-subtle">{formatKes(product.compareAtPriceKes)}</s>
            ) : null}
          </p>
          <p
            className={`mt-1 text-xs font-semibold ${
              availability === "out_of_stock"
                ? "text-ink-subtle"
                : availability === "low_stock"
                  ? "text-amber-700"
                  : "text-whatsapp"
            }`}
          >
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
