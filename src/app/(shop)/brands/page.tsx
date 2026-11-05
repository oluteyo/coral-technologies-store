import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { BrandGrid } from "@/components/catalog/brand-grid";
import { Container } from "@/components/ui/container";
import { getBrands } from "@/server/catalog";

export const metadata: Metadata = {
  title: "Laptop brands",
  description:
    "Shop laptops by brand at Coral Technologies, Mithoo Business Centre: Dell, HP, Lenovo, Apple, Asus, Acer, Microsoft Surface, MSI, Samsung, Toshiba, Huawei and more.",
  alternates: { canonical: "/brands" },
};

export default async function BrandsPage() {
  const brands = await getBrands();
  return (
    <>
      <PageHeader
        title="Laptop brands"
        description="Choose a brand to see what's in stock. If a brand isn't listed yet, ask us and we'll tell you what we can get."
        crumbs={[{ href: "/brands", label: "Brands" }]}
      />
      <Container className="py-8 sm:py-12">
        <BrandGrid brands={brands} />
      </Container>
    </>
  );
}
