import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ShieldCheck, Store, Truck } from "lucide-react";
import { BuyPanel } from "@/components/catalog/buy-panel";
import { ProductRail } from "@/components/catalog/product-card";
import { ProductGallery } from "@/components/catalog/product-gallery";
import { RecentlyViewed } from "@/components/product/recently-viewed";
import { Container } from "@/components/ui/container";
import { WishlistButton } from "@/components/wishlist/wishlist-button";
import { categoryPath, departmentForKind, departmentHref } from "@/config/departments";
import { keySpecs } from "@/lib/catalog/card-specs";
import {
  availabilityLabels,
  availabilityOf,
  conditionHelp,
  conditionLabel,
  discountPercent,
  formatKes,
  formatStorage,
} from "@/lib/catalog/format";
import { getConfigurations, getProductBySlug, getRelatedProducts, type ProductDetail } from "@/server/catalog";
import { getStoreSettings } from "@/server/store-settings";
import { specGroups, type Attributes } from "@/lib/catalog/specs";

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

  const [settings, related, configurations] = await Promise.all([
    getStoreSettings(),
    getRelatedProducts(product.id, product.categoryId),
    getConfigurations(product),
  ]);

  const availability = availabilityOf(product.stockQuantity);
  const discount = discountPercent(product.priceKes, product.compareAtPriceKes);
  const url = `${siteUrl}/product/${product.slug}`;
  const department = departmentForKind(product.category.kind);
  const card = { ...product, attributes: (product.attributes ?? {}) as Attributes, category: product.category };
  const key = keySpecs(card);
  const condition = conditionLabel(product.condition);
  const sectionHref = categoryPath(product.category.kind, product.category.slug);
  const crumbs = [
    ...(department ? [{ href: departmentHref(department.slug), label: department.name }] : [{ href: "/shop", label: "Shop" }]),
    ...(department && sectionHref !== departmentHref(department.slug) ? [{ href: sectionHref, label: product.category.name }] : []),
  ];
  const sections = [
    { id: "highlights", label: "Highlights" },
    { id: "specifications", label: "Specifications" },
    ...(product.condition ? [{ id: "condition", label: "Condition" }] : []),
    { id: "warranty", label: "Warranty" },
    { id: "delivery", label: "Delivery and collection" },
  ];

  return (
    <>
      {!product.isSample ? <ProductJsonLd product={product} url={url} /> : null}

      <Container className="pt-4 sm:pt-6">
        <nav aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center gap-1.5 text-sm text-ink-subtle">
            <li>
              <Link prefetch href="/" className="hover:text-brand-blue hover:underline">
                Home
              </Link>
            </li>
            {crumbs.map((c) => (
              <li key={c.href} className="flex items-center gap-1.5">
                <span aria-hidden="true">/</span>
                <Link prefetch href={c.href} className="hover:text-brand-blue hover:underline">
                  {c.label}
                </Link>
              </li>
            ))}
            <li className="flex min-w-0 items-center gap-1.5">
              <span aria-hidden="true">/</span>
              <span aria-current="page" className="max-w-[16rem] truncate text-ink-muted sm:max-w-md">
                {product.name}
              </span>
            </li>
          </ol>
        </nav>
      </Container>

      <Container className="grid gap-8 py-6 sm:py-8 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
        <div className="lg:sticky lg:top-44 lg:self-start">
          <ProductGallery images={product.images} name={product.name} kind={product.category.kind} />
        </div>

        <div>
          {product.isSample ? (
            <p className="mb-4 rounded-lg bg-amber-100 px-3 py-2 text-sm font-semibold text-amber-900">
              Sample listing for testing. This product is not for sale.
            </p>
          ) : null}

          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-sm font-semibold tracking-[0.08em] text-ink-subtle uppercase">{product.brand}</p>
              <h1 className="mt-1.5 font-wide text-2xl leading-tight font-extrabold text-brand-navy-deep sm:text-[2rem]">{product.name}</h1>
              {product.model ? <p className="mt-1.5 text-sm text-ink-muted">Model: {product.model}</p> : null}
            </div>
            <WishlistButton productId={product.id} productName={product.name} className="mt-1 shrink-0" />
          </div>

          {condition || product.warranty ? (
            <ul className="mt-4 flex flex-wrap gap-2">
              {condition ? (
                <li className="rounded-full bg-brand-blue-soft px-3 py-1 text-sm font-semibold text-brand-blue">{condition}</li>
              ) : null}
              {product.warranty ? (
                <li className="flex items-center gap-1.5 rounded-full bg-mist px-3 py-1 text-sm font-medium text-brand-navy">
                  <ShieldCheck className="size-4" aria-hidden="true" />
                  {product.warranty}
                </li>
              ) : null}
            </ul>
          ) : null}

          <div className="mt-5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <p className="tabular font-wide text-3xl font-extrabold text-brand-navy-deep sm:text-4xl">{formatKes(product.priceKes)}</p>
            {discount && product.compareAtPriceKes ? (
              <>
                <s className="tabular text-lg text-ink-subtle">{formatKes(product.compareAtPriceKes)}</s>
                <span className="rounded-md bg-brand-red-soft px-2 py-0.5 text-sm font-bold text-brand-red">
                  Save {formatKes(product.compareAtPriceKes - product.priceKes)} ({discount}%)
                </span>
              </>
            ) : null}
          </div>
          <p
            className={`mt-2 flex items-center gap-2 text-sm font-semibold ${
              availability === "out_of_stock" ? "text-ink-subtle" : availability === "low_stock" ? "text-amber-700" : "text-whatsapp"
            }`}
          >
            <span
              aria-hidden="true"
              className={`size-2 rounded-full ${availability === "out_of_stock" ? "bg-ink-subtle" : availability === "low_stock" ? "bg-amber-600" : "bg-whatsapp"}`}
            />
            {availabilityLabels[availability]}
            <span className="font-normal text-ink-muted">· at {settings.addressLine.split(",")[0]}</span>
          </p>

          {configurations.length ? (
            <div className="mt-6">
              <p id="config-label" className="text-sm font-semibold text-brand-navy">
                Configuration
              </p>
              <ul aria-labelledby="config-label" className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {configurations.map((c) => {
                  const current = c.id === product.id;
                  const text = [c.ramGb ? `${c.ramGb} GB RAM` : "", c.storageGb ? formatStorage(c.storageGb) : "", conditionLabel(c.condition) ?? ""]
                    .filter(Boolean)
                    .join(" · ");
                  return (
                    <li key={c.id}>
                      <Link
                        prefetch
                        href={`/product/${c.slug}`}
                        aria-current={current ? "page" : undefined}
                        className={`block h-full rounded-xl border-2 px-3 py-2.5 text-sm transition-colors ${
                          current ? "border-brand-navy-deep bg-paper" : "border-line hover:border-brand-navy/40"
                        }`}
                      >
                        <span className="block font-semibold text-brand-navy">{text || c.name}</span>
                        <span className="tabular mt-0.5 block text-ink-muted">{formatKes(c.priceKes)}</span>
                        {c.stockQuantity <= 0 ? <span className="mt-0.5 block text-xs text-ink-subtle">Out of stock</span> : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}

          {key.length ? (
            <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line">
              {key.slice(0, 6).map((k, i, all) => (
                <div key={k.key} className={`bg-surface px-4 py-3 ${all.length % 2 && i === all.length - 1 ? "col-span-2" : ""}`}>
                  <dt className="text-xs text-ink-subtle">{k.label}</dt>
                  <dd className="mt-0.5 font-semibold break-words text-brand-navy">{k.text}</dd>
                </div>
              ))}
            </dl>
          ) : null}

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

          <ul className="mt-5 grid gap-3 text-sm text-ink-muted sm:grid-cols-2">
            <li className="flex gap-2.5">
              <Store className="size-5 shrink-0 text-brand-blue" aria-hidden="true" />
              <span>
                <strong className="block text-ink">Free store pickup</strong>
                {settings.addressLine}
              </span>
            </li>
            <li className="flex gap-2.5">
              <Truck className="size-5 shrink-0 text-brand-blue" aria-hidden="true" />
              <span>
                <strong className="block text-ink">Delivery</strong>
                {settings.deliveryFeeKes > 0 ? `${formatKes(settings.deliveryFeeKes)} delivery fee, shown at checkout` : "Delivery cost confirmed with you on WhatsApp"}
              </span>
            </li>
          </ul>
        </div>
      </Container>

      {/* In-page sections */}
      <div className="sticky top-0 z-20 border-y border-line bg-surface/95 backdrop-blur md:static lg:sticky lg:top-40">
        <Container>
          <nav aria-label="On this page" className="-mx-4 flex gap-1 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
            {sections.map((sec) => (
              <a key={sec.id} href={`#${sec.id}`} className="shrink-0 border-b-2 border-transparent px-3 py-3 text-sm font-semibold whitespace-nowrap text-ink-muted hover:border-brand-navy hover:text-brand-navy">
                {sec.label}
              </a>
            ))}
          </nav>
        </Container>
      </div>

      <Container className="divide-y divide-line">
        <section id="highlights" aria-labelledby="highlights-heading" className="scroll-mt-40 py-10 sm:py-12">
          <h2 id="highlights-heading" className="font-wide text-xl font-extrabold text-brand-navy-deep sm:text-2xl">
            Highlights
          </h2>
          <div className="mt-5 grid gap-8 lg:grid-cols-[1.2fr_1fr]">
            {product.description ? (
              <p className="max-w-[65ch] leading-relaxed whitespace-pre-line text-ink-muted">{product.description}</p>
            ) : (
              <p className="text-ink-muted">The key details of this {department?.noun ?? "product"} are listed below. Ask us on WhatsApp if you want to know more.</p>
            )}
            {key.length ? (
              <ul className="grid gap-2 sm:grid-cols-2">
                {key.map((k) => (
                  <li key={k.key} className="rounded-xl bg-paper px-4 py-3">
                    <span className="block text-xs text-ink-subtle">{k.label}</span>
                    <span className="mt-0.5 block font-semibold text-brand-navy">{k.text}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </section>

        <section id="specifications" aria-labelledby="specs-heading" className="scroll-mt-40 py-10 sm:py-12">
          <h2 id="specs-heading" className="font-wide text-xl font-extrabold text-brand-navy-deep sm:text-2xl">
            Specifications
          </h2>
          <SpecTable product={product} />
        </section>

        {product.condition ? (
          <section id="condition" aria-labelledby="condition-heading" className="scroll-mt-40 py-10 sm:py-12">
            <h2 id="condition-heading" className="font-wide text-xl font-extrabold text-brand-navy-deep sm:text-2xl">
              Condition: {condition}
            </h2>
            <p className="mt-3 max-w-[65ch] text-ink-muted">{conditionHelp[product.condition]}</p>
            <p className="mt-2 max-w-[65ch] text-ink-muted">You&apos;re welcome to see it at the shop before you pay, or ask us for more photos on WhatsApp.</p>
          </section>
        ) : null}

        <section id="warranty" aria-labelledby="warranty-heading" className="scroll-mt-40 py-10 sm:py-12">
          <h2 id="warranty-heading" className="font-wide text-xl font-extrabold text-brand-navy-deep sm:text-2xl">
            Warranty
          </h2>
          {product.warranty ? (
            <p className="mt-3 flex max-w-[65ch] gap-2.5 text-ink-muted">
              <ShieldCheck className="size-5 shrink-0 text-brand-blue" aria-hidden="true" />
              <span>
                <strong className="text-ink">{product.warranty}.</strong> Keep your order reference. If something goes wrong, contact us or bring
                it to the shop and we&apos;ll handle the claim.
              </span>
            </p>
          ) : (
            <p className="mt-3 max-w-[65ch] text-ink-muted">No warranty is listed for this product. Ask us on WhatsApp before you buy.</p>
          )}
          <Link href="/warranty" className="mt-3 inline-block text-sm font-semibold text-brand-blue hover:underline">
            Warranty information
          </Link>
        </section>

        <section id="delivery" aria-labelledby="delivery-heading" className="scroll-mt-40 py-10 sm:py-12">
          <h2 id="delivery-heading" className="font-wide text-xl font-extrabold text-brand-navy-deep sm:text-2xl">
            Delivery and collection
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-line p-5">
              <p className="flex items-center gap-2 font-semibold text-brand-navy">
                <Store className="size-5 text-brand-blue" aria-hidden="true" /> Store pickup (free)
              </p>
              <p className="mt-2 text-sm text-ink-muted">
                Collect from Coral Technologies, {settings.addressLine}. We confirm on WhatsApp when your order is ready.
              </p>
            </div>
            <div className="rounded-xl border border-line p-5">
              <p className="flex items-center gap-2 font-semibold text-brand-navy">
                <Truck className="size-5 text-brand-blue" aria-hidden="true" /> Delivery
              </p>
              <p className="mt-2 text-sm text-ink-muted">
                {settings.deliveryFeeKes > 0
                  ? `Delivery fee: ${formatKes(settings.deliveryFeeKes)}, added at checkout. We confirm the delivery time with you on WhatsApp.`
                  : "We confirm the delivery cost and time with you on WhatsApp before you pay."}
              </p>
            </div>
          </div>
          <Link href="/delivery" className="mt-3 inline-block text-sm font-semibold text-brand-blue hover:underline">
            Delivery and collection details
          </Link>
        </section>

        {related.length ? (
          <section aria-labelledby="related-heading" className="py-10 sm:py-12">
            <h2 id="related-heading" className="font-wide text-xl font-extrabold text-brand-navy-deep sm:text-2xl">
              You may also like
            </h2>
            <div className="mt-6">
              <ProductRail products={related} label="Related products" />
            </div>
          </section>
        ) : null}

        <RecentlyViewed productId={product.id} />
      </Container>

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
    <div className="mt-5 grid gap-5 lg:grid-cols-2">
      {groups.map((g) => (
        <table key={g.title} className="w-full overflow-hidden rounded-xl border border-line text-sm">
          <caption className="bg-paper px-4 py-2.5 text-left text-xs font-bold tracking-wide text-brand-navy uppercase">{g.title}</caption>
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
