import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BadgeCheck, MapPin, ShieldCheck } from "lucide-react";
import { BuyPanel } from "@/components/catalog/buy-panel";
import { ProductGrid } from "@/components/catalog/product-card";
import { ProductGallery } from "@/components/catalog/product-gallery";
import { PageHeader } from "@/components/layout/page-header";
import { Container } from "@/components/ui/container";
import {
  availabilityLabels,
  availabilityOf,
  conditionHelp,
  conditionLabel,
  discountPercent,
  formatKes,
  formatStorage,
} from "@/lib/catalog/format";
import { getProductBySlug, getRelatedProducts, type ProductDetail } from "@/server/catalog";
import { getStoreSettings } from "@/server/store-settings";
import { categoryHref } from "@/config/catalog";
import { specGroups } from "@/lib/catalog/specs";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export async function generateMetadata({ params }: PageProps<"/product/[slug]">): Promise<Metadata> {
  const product = await getProductBySlug((await params).slug);
  if (!product) return { title: "Product not found", robots: { index: false } };
  const summary = [product.processor, product.ramGb && `${product.ramGb}GB RAM`, product.storageGb && `${formatStorage(product.storageGb)} ${product.storageType ?? ""}`.trim()]
    .filter(Boolean)
    .join(", ");
  const condition = conditionLabel(product.condition);
  const description = `${product.name}${condition ? `, ${condition}` : ""}${summary ? `, ${summary}` : ""}. ${formatKes(product.priceKes)} at Coral Technologies, Mithoo Business Centre.`;
  return {
    title: condition ? `${product.name} (${condition})` : product.name,
    description,
    alternates: { canonical: `/product/${product.slug}` },
    robots: product.isSample ? { index: false } : undefined,
    openGraph: {
      title: product.name,
      description,
      type: "website",
      images: product.images[0]
        ? [{ url: `${product.images[0].baseUrl}/f_jpg,c_pad,b_white,w_1200,h_630/${product.images[0].publicId}`, width: 1200, height: 630 }]
        : undefined,
    },
  };
}

export default async function ProductPage({ params }: PageProps<"/product/[slug]">) {
  const product = await getProductBySlug((await params).slug);
  if (!product) notFound();

  const [settings, related] = await Promise.all([
    getStoreSettings(),
    getRelatedProducts(product.id, product.categoryId),
  ]);

  const availability = availabilityOf(product.stockQuantity);
  const discount = discountPercent(product.priceKes, product.compareAtPriceKes);
  const url = `${siteUrl}/product/${product.slug}`;

  return (
    <>
      {!product.isSample ? <ProductJsonLd product={product} url={url} /> : null}

      <PageHeader
        title={product.name}
        crumbs={[
          { href: "/shop", label: "Shop" },
          { href: categoryHref(product.category.slug), label: product.category.name },
          { href: `/product/${product.slug}`, label: product.name },
        ]}
      />

      <Container className="grid gap-8 py-8 sm:py-12 lg:grid-cols-2 lg:gap-14">
        <ProductGallery images={product.images} name={product.name} kind={product.category.kind} />

        <div>
          {product.isSample ? (
            <p className="mb-4 rounded-lg bg-amber-100 px-3 py-2 text-sm font-semibold text-amber-900">
              Sample listing for testing. This product is not for sale.
            </p>
          ) : null}

          <p className="text-sm font-medium text-ink-subtle">
            {product.brand}
            {product.model ? ` · ${product.model}` : ""}
          </p>

          <div className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <p className="tabular font-wide text-3xl font-extrabold text-brand-navy">
              {formatKes(product.priceKes)}
            </p>
            {discount && product.compareAtPriceKes ? (
              <>
                <s className="tabular text-lg text-ink-subtle">{formatKes(product.compareAtPriceKes)}</s>
                <span className="rounded-md bg-brand-red px-2 py-0.5 text-sm font-bold text-white">
                  Save {formatKes(product.compareAtPriceKes - product.priceKes)} ({discount}%)
                </span>
              </>
            ) : null}
          </div>

          <dl className="mt-6 grid gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-2">
            {product.condition ? (
              <div className="bg-surface p-4">
                <dt className="text-xs font-medium text-ink-subtle">Condition</dt>
                <dd className="mt-0.5 font-semibold text-brand-navy">{conditionLabel(product.condition)}</dd>
                <dd className="mt-1 text-xs text-ink-muted">{conditionHelp[product.condition]}</dd>
              </div>
            ) : null}
            <div className="bg-surface p-4">
              <dt className="text-xs font-medium text-ink-subtle">Availability</dt>
              <dd
                className={`mt-0.5 font-semibold ${
                  availability === "out_of_stock" ? "text-ink-subtle" : availability === "low_stock" ? "text-amber-700" : "text-whatsapp"
                }`}
              >
                {availabilityLabels[availability]}
              </dd>
              <dd className="mt-1 text-xs text-ink-muted">At {settings.addressLine}</dd>
            </div>
          </dl>

          <div className="mt-6">
            <BuyPanel
              productId={product.id}
              slug={product.slug}
              whatsappNumber={settings.whatsappNumber}
              name={product.name}
              priceKes={product.priceKes}
              stock={product.stockQuantity}
              productUrl={url}
            />
          </div>

          <ul className="mt-6 space-y-3 text-sm text-ink-muted">
            {product.warranty ? (
              <li className="flex gap-2">
                <ShieldCheck className="size-5 shrink-0 text-brand-blue" aria-hidden="true" />
                <span>
                  <strong className="text-ink">Warranty:</strong> {product.warranty}
                </span>
              </li>
            ) : null}
            <li className="flex gap-2">
              <MapPin className="size-5 shrink-0 text-brand-blue" aria-hidden="true" />
              <span>See it in person at {settings.addressLine}.</span>
            </li>
            <li className="flex gap-2">
              <BadgeCheck className="size-5 shrink-0 text-brand-blue" aria-hidden="true" />
              <span>Repairs and upgrades available at the same shop.</span>
            </li>
          </ul>
        </div>
      </Container>

      <Container className="grid gap-10 pb-12 lg:grid-cols-[1fr_1fr] lg:gap-14">
        {product.description ? (
          <section aria-labelledby="about-heading">
            <h2 id="about-heading" className="font-wide text-xl font-extrabold text-brand-navy">
              About this {product.category.slug === "accessories" ? "item" : "product"}
            </h2>
            <p className="mt-3 max-w-[65ch] leading-relaxed whitespace-pre-line text-ink-muted">
              {product.description}
            </p>
          </section>
        ) : null}

        <section aria-labelledby="specs-heading">
          <h2 id="specs-heading" className="font-wide text-xl font-extrabold text-brand-navy">
            Specifications
          </h2>
          <SpecTable product={product} />
        </section>
      </Container>

      {related.length ? (
        <section aria-labelledby="related-heading" className="border-t border-line bg-mist py-12">
          <Container>
            <h2 id="related-heading" className="font-wide text-xl font-extrabold text-brand-navy">
              More {product.category.name.toLowerCase()}
            </h2>
            <div className="mt-6">
              <ProductGrid products={related} />
            </div>
          </Container>
        </section>
      ) : null}

      {/* Room for the sticky price bar on phones, so it never covers the footer. */}
      <div aria-hidden="true" className="h-20 lg:hidden" />
    </>
  );
}

/**
 * Specifications in groups that follow the category's form (src/lib/catalog/specs.ts):
 * a laptop shows Processor, Memory and storage, Graphics, Display…; a phone
 * shows Chipset, Display, Camera, Battery… Only details the shop entered are
 * listed. Extra specifications typed by the shop come last.
 */
function SpecTable({ product }: { product: ProductDetail }) {
  const groups = specGroups(product.category.kind, product);
  if (product.condition && groups[0]) groups[0].rows.push(["Condition", conditionLabel(product.condition) ?? ""]);
  if (product.warranty && groups[0]) groups[0].rows.push(["Warranty", product.warranty]);
  const extra = product.specifications.filter((x) => x.value).map((x) => [x.label, x.value] as [string, string]);
  if (extra.length) groups.push({ title: "More details", rows: extra });

  return (
    <div className="mt-3 space-y-5">
      {groups.map((g) => (
        <table key={g.title} className="w-full overflow-hidden rounded-xl border border-line text-sm">
          <caption className="bg-mist px-4 py-2 text-left text-xs font-bold tracking-wide text-brand-navy uppercase">{g.title}</caption>
          <tbody>
            {g.rows.map(([label, value], i) => (
              <tr key={`${label}-${i}`} className="border-t border-line first:border-t-0 sm:first:border-t">
                <th scope="row" className="w-2/5 px-4 py-2.5 text-left align-top font-medium text-ink-subtle">
                  {label}
                </th>
                <td className="px-4 py-2.5 align-top break-words text-ink">{value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ))}
    </div>
  );
}

/**
 * Structured data so search engines can show price and availability.
 * Not emitted for sample listings.
 */
function ProductJsonLd({ product, url }: { product: ProductDetail; url: string }) {
  // Only stated when the shop has set a condition for this product.
  const conditionUrl =
    product.condition === "brand_new"
      ? "https://schema.org/NewCondition"
      : product.condition === "refurbished"
        ? "https://schema.org/RefurbishedCondition"
        : product.condition === "ex_uk" || product.condition === "used"
          ? "https://schema.org/UsedCondition"
          : undefined;
  const data = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    brand: { "@type": "Brand", name: product.brand },
    model: product.model ?? undefined,
    description: product.description ?? undefined,
    image: product.images.map((i) => `${i.baseUrl}/f_auto,q_auto,w_1200/${i.publicId}`),
    sku: product.slug,
    offers: {
      "@type": "Offer",
      url,
      priceCurrency: "KES",
      price: product.priceKes,
      itemCondition: conditionUrl,
      availability:
        product.stockQuantity > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      seller: { "@type": "Organization", name: "Coral Technologies" },
    },
  };
  return (
    <script
      type="application/ld+json"
      // JSON.stringify output with "<" escaped cannot break out of the script tag.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
