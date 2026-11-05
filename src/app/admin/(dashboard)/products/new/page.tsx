import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductForm } from "@/components/admin/product-form";
import { PageTitle, Skeleton } from "@/components/admin/ui";
import { PHONES_CATEGORY } from "@/config/catalog";
import { requireAdmin } from "@/server/admin/auth";
import { emptyProduct } from "@/server/admin/product-defaults";
import { listCategoriesForAdmin } from "@/server/admin/queries";

export const metadata: Metadata = { title: "Add product" };

/** /admin/products/new?kind=phone opens the form with Phones already chosen. */
export default function NewProductPage({ searchParams }: PageProps<"/admin/products/new">) {
  return (
    <Suspense fallback={<Skeleton rows={6} />}>
      <NewProduct searchParams={searchParams} />
    </Suspense>
  );
}

async function NewProduct({ searchParams }: Pick<PageProps<"/admin/products/new">, "searchParams">) {
  await requireAdmin("products:write");
  const [categories, sp] = await Promise.all([listCategoriesForAdmin(), searchParams]);
  const phone = sp.kind === "phone" ? categories.find((c) => c.slug === PHONES_CATEGORY) : undefined;
  const firstLaptopCategory = categories.find((c) => c.slug !== PHONES_CATEGORY);
  return (
    <>
      <PageTitle
        back={{ href: "/admin/products", label: "Products" }}
        title={phone ? "Add phone" : "Add product"}
        description="You can add photos after creating it."
      />
      <ProductForm defaults={emptyProduct((phone ?? firstLaptopCategory ?? categories[0])?.id)} categories={categories} canDelete={false} />
    </>
  );
}
