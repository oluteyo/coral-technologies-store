import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CatalogListing } from "@/components/catalog/catalog-listing";
import { CollectionSkeleton, ListingSkeleton } from "@/components/catalog/listing-skeleton";
import { PageHeader } from "@/components/layout/page-header";
import { Container } from "@/components/ui/container";
import { categories, findCategory, PHONES_CATEGORY } from "@/config/catalog";
import { isCategoryKind } from "@/lib/catalog/kinds";
import { KINDS } from "@/lib/catalog/specs";
import { getCategoryBySlug } from "@/server/catalog";

export function generateStaticParams() {
  return categories.filter((c) => c.slug !== PHONES_CATEGORY).map((c) => ({ slug: c.slug }));
}

/**
 * Category name and description come from the database (admin-editable).
 * If the database can't be reached, the built-in names are used.
 */
async function loadCategory(slug: string) {
  const fromDb = await getCategoryBySlug(slug);
  if (fromDb === null) return null; // hidden or removed by the admin
  if (fromDb) return { slug: fromDb.slug, name: fromDb.name, description: fromDb.description, kind: fromDb.kind };
  const fallback = findCategory(slug); // database unreachable
  return fallback ? { slug: fallback.slug, name: fallback.name, description: fallback.blurb } : null;
}

export async function generateMetadata({ params }: PageProps<"/category/[slug]">): Promise<Metadata> {
  const category = await loadCategory((await params).slug);
  if (!category) return {};
  return {
    title: category.name,
    description: `${category.name} at Coral Technologies, Mithoo Business Centre.${category.description ? ` ${category.description}.` : ""}`,
    alternates: { canonical: `/category/${category.slug}` },
  };
}

/** The category is read inside <Suspense>; see the brand page for why. */
export default function CategoryPage({ params, searchParams }: PageProps<"/category/[slug]">) {
  return (
    <Suspense fallback={<CollectionSkeleton />}>
      <CategoryContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function CategoryContent({ params, searchParams }: Pick<PageProps<"/category/[slug]">, "params" | "searchParams">) {
  const category = await loadCategory((await params).slug);
  if (!category) notFound();
  const kind = "kind" in category && isCategoryKind(category.kind) ? category.kind : undefined;

  return (
    <>
      <PageHeader
        title={category.name}
        description={category.description ?? undefined}
        crumbs={[
          { href: "/shop", label: "Shop" },
          { href: `/category/${category.slug}`, label: category.name },
        ]}
      />
      <Container className="py-8 sm:py-12">
        <Suspense fallback={<ListingSkeleton />}>
          <CatalogListing
            searchParams={searchParams}
            path={`/category/${category.slug}`}
            scope={{ categorySlug: category.slug, kind }}
            subject={category.name}
            noun={kind && kind !== "other" ? KINDS[kind].noun : "product"}
          />
        </Suspense>
      </Container>
    </>
  );
}
