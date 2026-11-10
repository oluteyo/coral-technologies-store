import type { Metadata } from "next";
import { Suspense } from "react";
import { CatalogListing } from "@/components/catalog/catalog-listing";
import { ListingSkeleton } from "@/components/catalog/listing-skeleton";
import { PageHeader } from "@/components/layout/page-header";
import { Container } from "@/components/ui/container";

export const metadata: Metadata = {
  title: "Latest deals",
  description: "Products with a genuine price reduction at Coral Technologies.",
  alternates: { canonical: "/deals" },
};

/** Only products whose price was genuinely reduced (a higher earlier price was entered by the shop). */
export default function DealsPage({ searchParams }: PageProps<"/deals">) {
  return (
    <>
      <PageHeader
        title="Latest deals"
        description="Products with a reduced price. Each shows its earlier price and how much you save."
        crumbs={[{ href: "/deals", label: "Deals" }]}
      />
      <Container className="py-8 sm:py-12">
        <Suspense fallback={<ListingSkeleton />}>
          <CatalogListing searchParams={searchParams} path="/deals" scope={{ deals: true }} subject="Deals" noun="deal" />
        </Suspense>
      </Container>
    </>
  );
}
