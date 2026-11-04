import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CatalogueEmpty } from "@/components/catalog/catalogue-empty";
import { PageHeader } from "@/components/layout/page-header";
import { Container } from "@/components/ui/container";
import { categories, findCategory } from "@/config/catalog";
import { getStoreSettings } from "@/server/store-settings";

export function generateStaticParams() {
  return categories.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/category/[slug]">): Promise<Metadata> {
  const category = findCategory((await params).slug);
  if (!category) return {};
  return {
    title: category.name,
    description: `${category.name} at Coral Technologies, Mithoo Mall. ${category.blurb}.`,
  };
}

export default async function CategoryPage({ params }: PageProps<"/category/[slug]">) {
  const category = findCategory((await params).slug);
  if (!category) notFound();
  const settings = await getStoreSettings();

  return (
    <>
      <PageHeader
        title={category.name}
        description={category.blurb}
        crumbs={[
          { href: "/shop", label: "Shop" },
          { href: `/category/${category.slug}`, label: category.name },
        ]}
      />
      <Container className="py-10 sm:py-14">
        <CatalogueEmpty whatsappNumber={settings.whatsappNumber} subject={category.name} />
      </Container>
    </>
  );
}
