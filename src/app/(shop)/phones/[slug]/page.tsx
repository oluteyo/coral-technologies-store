import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CatalogListing } from "@/components/catalog/catalog-listing";
import { CollectionSkeleton, ListingSkeleton } from "@/components/catalog/listing-skeleton";
import { PageHeader } from "@/components/layout/page-header";
import { Container } from "@/components/ui/container";
import { brandItem, PHONES_CATEGORY, phoneBrands, withArticle } from "@/config/catalog";
import { findBrand } from "@/server/catalog";

/** Major phone brands are built ahead; any other phone brand you list is built on first visit. */
export function generateStaticParams() {
  return phoneBrands.map((b) => ({ slug: b.slug }));
}

/** "Samsung phones", "Apple iPhones". */
const titleFor = (name: string) => `${brandItem(name, "phone")}s`;

export async function generateMetadata({ params }: PageProps<"/phones/[slug]">): Promise<Metadata> {
  const brand = await findBrand((await params).slug, "phones");
  if (!brand) return {};
  return {
    title: titleFor(brand.name),
    description: `${titleFor(brand.name)} at Coral Technologies, Mithoo Business Centre. Compare RAM, storage and prices.`,
    alternates: { canonical: `/phones/${brand.slug}` },
    // A brand with nothing listed is still useful to visitors, but not worth indexing yet.
    robots: brand.count === 0 ? { index: false } : undefined,
  };
}

/** The brand is read inside <Suspense>, like the laptop brand pages (see there for why). */
export default function PhoneBrandPage({ params, searchParams }: PageProps<"/phones/[slug]">) {
  return (
    <Suspense fallback={<CollectionSkeleton />}>
      <PhoneBrandContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function PhoneBrandContent({ params, searchParams }: Pick<PageProps<"/phones/[slug]">, "params" | "searchParams">) {
  const brand = await findBrand((await params).slug, "phones");
  if (!brand) notFound();
  const title = titleFor(brand.name);

  return (
    <>
      <PageHeader
        title={title}
        description={
          brand.count > 0
            ? `${title} in stock at Coral Technologies.`
            : `Looking for ${withArticle(brandItem(brand.name, "phone"))}? Ask us and we'll tell you what we can get.`
        }
        crumbs={[
          { href: "/phones", label: "Phones" },
          { href: `/phones/${brand.slug}`, label: title },
        ]}
      />
      <Container className="py-8 sm:py-12">
        <Suspense fallback={<ListingSkeleton />}>
          <CatalogListing
            searchParams={searchParams}
            path={`/phones/${brand.slug}`}
            scope={{ brand: brand.match, categorySlug: PHONES_CATEGORY }}
            subject={title}
            brandName={brand.name}
            noun="phone"
          />
        </Suspense>
      </Container>
    </>
  );
}
