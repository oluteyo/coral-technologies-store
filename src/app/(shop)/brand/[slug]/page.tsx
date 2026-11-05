import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CatalogListing } from "@/components/catalog/catalog-listing";
import { ListingSkeleton } from "@/components/catalog/listing-skeleton";
import { PageHeader } from "@/components/layout/page-header";
import { Container } from "@/components/ui/container";
import { brands, findBrand } from "@/config/catalog";

export function generateStaticParams() {
  return brands.map((b) => ({ slug: b.slug }));
}

export async function generateMetadata({ params }: PageProps<"/brand/[slug]">): Promise<Metadata> {
  const brand = findBrand((await params).slug);
  if (!brand) return {};
  return {
    title: `${brand.name} laptops`,
    description: `${brand.name} laptops in brand new, Ex-UK and refurbished condition at Coral Technologies, Mithoo Mall.`,
    alternates: { canonical: `/brand/${brand.slug}` },
  };
}

export default async function BrandPage({ params, searchParams }: PageProps<"/brand/[slug]">) {
  const brand = findBrand((await params).slug);
  if (!brand) notFound();
  const title = `${brand.name} laptops`;

  return (
    <>
      <PageHeader
        title={title}
        description={`${brand.name} laptops in brand new, Ex-UK and refurbished condition.`}
        crumbs={[
          { href: "/shop", label: "Shop" },
          { href: `/brand/${brand.slug}`, label: title },
        ]}
      />
      <Container className="py-8 sm:py-12">
        <Suspense fallback={<ListingSkeleton />}>
          <CatalogListing
            searchParams={searchParams}
            path={`/brand/${brand.slug}`}
            scope={{ brand: brand.slug }}
            subject={title}
          />
        </Suspense>
      </Container>
    </>
  );
}
