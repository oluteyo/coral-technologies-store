import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CatalogueEmpty } from "@/components/catalog/catalogue-empty";
import { PageHeader } from "@/components/layout/page-header";
import { Container } from "@/components/ui/container";
import { brands, findBrand } from "@/config/catalog";
import { getStoreSettings } from "@/server/store-settings";

export function generateStaticParams() {
  return brands.map((b) => ({ slug: b.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/brand/[slug]">): Promise<Metadata> {
  const brand = findBrand((await params).slug);
  if (!brand) return {};
  return {
    title: `${brand.name} laptops`,
    description: `${brand.name} laptops in brand new, Ex-UK and refurbished condition at Coral Technologies, Mithoo Mall.`,
  };
}

export default async function BrandPage({ params }: PageProps<"/brand/[slug]">) {
  const brand = findBrand((await params).slug);
  if (!brand) notFound();
  const settings = await getStoreSettings();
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
      <Container className="py-10 sm:py-14">
        <CatalogueEmpty whatsappNumber={settings.whatsappNumber} subject={title} />
      </Container>
    </>
  );
}
