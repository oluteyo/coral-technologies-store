import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductForm } from "@/components/admin/product-form";
import { PageTitle, Skeleton } from "@/components/admin/ui";
import { isCategoryKind } from "@/lib/catalog/kinds";
import { KINDS } from "@/lib/catalog/specs";
import { requireAdmin } from "@/server/admin/auth";
import { emptyProduct, productCopyToForm } from "@/server/admin/product-defaults";
import { getProductForEdit, listCategoriesForAdmin } from "@/server/admin/queries";
import { SHOP_KINDS } from "@/config/departments";

export const metadata: Metadata = { title: "Add product" };

/**
 * /admin/products/new               – start with the first laptop category
 * /admin/products/new?kind=phone    – start with a phone category
 * /admin/products/new?from=<id>     – another configuration of an existing product
 */
export default function NewProductPage({ searchParams }: PageProps<"/admin/products/new">) {
  return (
    <Suspense fallback={<Skeleton rows={6} />}>
      <NewProduct searchParams={searchParams} />
    </Suspense>
  );
}

async function NewProduct({ searchParams }: Pick<PageProps<"/admin/products/new">, "searchParams">) {
  await requireAdmin("products:write");
  const [all, sp] = await Promise.all([listCategoriesForAdmin(), searchParams]);
  // Only categories in the shop's eight departments (networking, tablets and "other" are retired).
  const categories = all.filter((c) => SHOP_KINDS.includes(c.kind));
  const from = typeof sp.from === "string" ? await getProductForEdit(sp.from) : null;

  if (from) {
    return (
      <>
        <PageTitle back={{ href: `/admin/products/${from.id}`, label: from.name }} title="Add another configuration" description="A separate listing with its own price, stock and photos." />
        <ProductForm defaults={productCopyToForm(from)} categories={categories} canDelete={false} copyOf={from.name} />
      </>
    );
  }

  const kind = isCategoryKind(sp.kind) ? sp.kind : "laptop";
  const start = categories.find((c) => c.kind === kind && c.isActive) ?? categories.find((c) => c.kind === kind) ?? categories[0];
  const noun = start ? KINDS[start.kind].noun : "product";
  return (
    <>
      <PageTitle
        back={{ href: "/admin/products", label: "Products" }}
        title={kind === "laptop" ? "Add product" : `Add ${noun}`}
        description="Choose the category first; the form adapts to it. You can add photos after creating it."
      />
      <ProductForm defaults={emptyProduct(start?.id, start?.kind)} categories={categories} canDelete={false} />
    </>
  );
}
