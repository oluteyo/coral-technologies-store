import Link from "next/link";
import { siteConfig } from "@/config/site";
import { cardSpecs } from "@/lib/catalog/card-specs";
import { availabilityLabels, availabilityOf, conditionLabel, discountPercent, formatKes } from "@/lib/catalog/format";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";
import type { ProductCardData } from "@/server/catalog";
import { ProductImage } from "./product-image";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

/**
 * A product in a grid. Every card has the same shape: a fixed 4:3 photo
 * area, brand and category, the name (two lines at most), up to four key
 * details chosen for its kind of product (src/lib/catalog/card-specs.ts),
 * price, stock, and two actions. The whole card opens the product page;
 * the WhatsApp button sits above that link and starts an enquiry instead.
 */
export function ProductCard({ product, priority = false }: { product: ProductCardData; priority?: boolean }) {
  const availability = availabilityOf(product.stockQuantity);
  const discount = discountPercent(product.priceKes, product.compareAtPriceKes);
  const specs = cardSpecs(product);
  const condition = conditionLabel(product.condition);
  const href = `/product/${product.slug}`;
  const enquiry = buildWhatsAppUrl(
    siteConfig.whatsappNumber,
    [
      "Hello Coral Technologies, I'm interested in:",
      product.name,
      `Listed price: ${formatKes(product.priceKes)}`,
      `${siteUrl}${href}`,
      "Is it available?",
    ].join("\n"),
  );

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-[0_1px_2px_rgb(6_20_47/0.04)] transition-[border-color,box-shadow] hover:border-brand-blue/60 hover:shadow-[0_6px_20px_-8px_rgb(6_20_47/0.25)]">
      <div className="relative aspect-[4/3] overflow-hidden bg-white">
        <ProductImage
          baseUrl={product.image?.baseUrl}
          publicId={product.image?.publicId}
          alt={product.image?.alt ?? product.name}
          sizes="(min-width: 1280px) 290px, (min-width: 768px) 33vw, 50vw"
          priority={priority}
          kind={product.category.kind}
          className="p-3 transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        />
        <div className="absolute top-2 left-2 flex max-w-[calc(100%-1rem)] flex-col items-start gap-1">
          {discount ? (
            <span className="rounded-md bg-brand-red px-2 py-0.5 text-xs font-bold text-white">Save {discount}%</span>
          ) : null}
          {condition ? (
            <span className="rounded-md border border-line bg-surface/90 px-2 py-0.5 text-[0.7rem] font-semibold text-brand-navy backdrop-blur">
              {condition}
            </span>
          ) : null}
          {product.isSample ? (
            <span className="rounded-md bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">Sample listing</span>
          ) : null}
        </div>
      </div>

      <div className="flex flex-1 flex-col border-t border-line p-3 sm:p-4">
        <p className="truncate text-[0.7rem] font-semibold tracking-wide text-ink-subtle uppercase">
          {product.brand}
          <span className="font-medium normal-case"> · {product.category.name}</span>
        </p>
        <h3 className="mt-1 line-clamp-2 min-h-[2.5rem] text-sm leading-5 font-semibold text-brand-navy sm:text-[0.95rem] sm:leading-snug sm:min-h-[2.75rem]">
          {/* The link covers the whole card, so the entire card is tappable. */}
          <Link prefetch href={href} className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:rounded-xl focus-visible:after:outline-2 focus-visible:after:outline-brand-blue">
            {product.name}
          </Link>
        </h3>

        {specs.length ? (
          <ul aria-label="Key details" className="mt-2 flex flex-wrap gap-1">
            {specs.map((s) => (
              <li
                key={s.key}
                title={s.label}
                className="max-w-full truncate rounded-md bg-mist px-1.5 py-0.5 text-[0.7rem] leading-4 text-ink-muted sm:text-xs"
              >
                {s.text}
              </li>
            ))}
          </ul>
        ) : null}

        <div className="mt-auto pt-3">
          <p className="tabular flex flex-wrap items-baseline gap-x-2">
            <span className="text-base font-extrabold text-brand-navy sm:text-lg">{formatKes(product.priceKes)}</span>
            {discount && product.compareAtPriceKes ? (
              <s className="text-xs text-ink-subtle sm:text-sm">{formatKes(product.compareAtPriceKes)}</s>
            ) : null}
          </p>
          <p
            className={`mt-0.5 flex items-center gap-1.5 text-xs font-semibold ${
              availability === "out_of_stock" ? "text-ink-subtle" : availability === "low_stock" ? "text-amber-700" : "text-whatsapp"
            }`}
          >
            <span
              aria-hidden="true"
              className={`size-1.5 rounded-full ${availability === "out_of_stock" ? "bg-ink-subtle" : availability === "low_stock" ? "bg-amber-600" : "bg-whatsapp"}`}
            />
            {availabilityLabels[availability]}
          </p>

          {/* Above the card-wide link (z-10), so each does its own thing. */}
          <div className="relative z-10 mt-3 flex gap-2">
            <Link prefetch
              href={href}
              tabIndex={-1}
              className="flex h-10 flex-1 items-center justify-center rounded-lg border border-line text-sm font-semibold text-brand-navy transition-colors hover:border-brand-blue hover:text-brand-blue"
            >
              View details
            </Link>
            <a
              href={enquiry}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Ask about ${product.name} on WhatsApp`}
              title="Ask on WhatsApp"
              className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-whatsapp text-white transition-colors hover:bg-whatsapp-hover"
            >
              <WhatsAppIcon className="size-5" />
            </a>
          </div>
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
