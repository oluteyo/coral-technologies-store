import type { Metadata } from "next";
import { Suspense } from "react";
import { CatalogListing } from "@/components/catalog/catalog-listing";
import { ListingSkeleton } from "@/components/catalog/listing-skeleton";
import { PageHeader } from "@/components/layout/page-header";
import { Container } from "@/components/ui/container";

export const metadata: Metadata = {
  title: "Shop all products",
  description:
    "Browse Dell, HP, Lenovo, Apple, Asus, Acer and other laptops, desktop computers and accessories at Coral Technologies, Mithoo Business Centre. Filter by price, processor, RAM and storage.",
  alternates: { canonical: "/shop" },
};

export default function ShopPage({ searchParams }: PageProps<"/shop">) {
  return (
    <>
      <PageHeader
        title="All products"
        description="Laptops, desktops and accessories from Coral Technologies."
        crumbs={[{ href: "/shop", label: "Shop" }]}
      />
      <Container className="py-8 sm:py-12">
        {/* Filters come from the URL, which is only known per request. */}
        <Suspense fallback={<ListingSkeleton />}>
          <CatalogListing searchParams={searchParams} path="/shop" />
        </Suspense>
      </Container>
    </>
  );
}
