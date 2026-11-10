import type { Metadata } from "next";
import { Suspense } from "react";
import { BrandGrid } from "@/components/catalog/brand-grid";
import { CatalogListing } from "@/components/catalog/catalog-listing";
import { ListingSkeleton } from "@/components/catalog/listing-skeleton";
import { PageHeader } from "@/components/layout/page-header";
import { Container } from "@/components/ui/container";
import { PHONES_CATEGORY } from "@/config/catalog";
import { getBrands } from "@/server/catalog";

export const metadata: Metadata = {
  title: "Phones",
  description:
    "Smartphones at Coral Technologies, Mithoo Business Centre: Samsung, Apple iPhone, Tecno, Infinix, Itel, Xiaomi, Oppo, Vivo, Realme, Huawei, Honor, Nokia, Google Pixel and OnePlus.",
  alternates: { canonical: "/phones" },
};

/**
 * The phones section: every major phone brand sold in Kenya, then the
 * phones listed in the "Phones" category (Admin → Products).
 */
export default async function PhonesPage({ searchParams }: PageProps<"/phones">) {
  const brands = await getBrands("phones");
  return (
    <>
      <PageHeader
        title="Phones"
        description="Choose a brand, or browse every phone we have listed. If you don't see the model you want, ask us on WhatsApp and we'll tell you what we can get."
        crumbs={[{ href: "/phones", label: "Phones" }]}
      />
      <Container className="space-y-10 py-8 sm:py-12">
        <section aria-labelledby="phone-brands-heading">
          <h2 id="phone-brands-heading" className="font-wide text-xl font-bold text-brand-navy">
            Phone brands
          </h2>
          <div className="mt-4">
            <BrandGrid brands={brands} hrefBase="/phones" noun="phone" />
          </div>
        </section>
        <section aria-labelledby="all-phones-heading">
          <h2 id="all-phones-heading" className="font-wide text-xl font-bold text-brand-navy">
            All phones
          </h2>
          <div className="mt-4">
            <Suspense fallback={<ListingSkeleton />}>
              <CatalogListing
                searchParams={searchParams}
                path="/phones"
                scope={{ categorySlug: PHONES_CATEGORY, kind: "phone" }}
                subject="Phones"
                noun="phone"
              />
            </Suspense>
          </div>
        </section>
      </Container>
    </>
  );
}
