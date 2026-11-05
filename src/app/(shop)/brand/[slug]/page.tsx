import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CatalogListing } from "@/components/catalog/catalog-listing";
import { ListingSkeleton } from "@/components/catalog/listing-skeleton";
import { PageHeader } from "@/components/layout/page-header";
import { Container } from "@/components/ui/container";
import { majorBrands } from "@/config/catalog";
import { findBrand } from "@/server/catalog";

/** Major brands are built ahead; any other brand you list is built on first visit. */
export function generateStaticParams() {
  return majorBrands.map((b) => ({ slug: b.slug }));
}

export async function generateMetadata({ params }: PageProps<"/brand/[slug]">): Promise<Metadata> {
  const brand = await findBrand((await params).slug);
  if (!brand) return {};
  return {
    title: `${brand.name} laptops`,
    description: `${brand.name} laptops at Coral Technologies, Mithoo Business Centre. Compare processors, RAM, storage and prices.`,
    alternates: { canonical: `/brand/${brand.slug}` },
    // A brand with nothing listed is still useful to visitors, but not worth indexing yet.
    robots: brand.count === 0 ? { index: false } : undefined,
  };
}

export default async function BrandPage({ params, searchParams }: PageProps<"/brand/[slug]">) {
  const brand = await findBrand((await params).slug);
  if (!brand) notFound();
  const title = `${brand.name} laptops`;

  return (
    <>
      <PageHeader
        title={title}
        description={
          brand.count > 0
            ? `${brand.name} laptops in stock at Coral Technologies.`
            : `Looking for a ${brand.name} laptop? Ask us and we'll tell you what we can get.`
        }
        crumbs={[
          { href: "/brands", label: "Brands" },
          { href: `/brand/${brand.slug}`, label: title },
        ]}
      />
      <Container className="py-8 sm:py-12">
        <Suspense fallback={<ListingSkeleton />}>
          <CatalogListing
            searchParams={searchParams}
            path={`/brand/${brand.slug}`}
            scope={{ brand: brand.match }}
            subject={title}
            brandName={brand.name}
          />
        </Suspense>
      </Container>
    </>
  );
}
