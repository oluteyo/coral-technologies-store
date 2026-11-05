import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductForm } from "@/components/admin/product-form";
import { PageTitle, Skeleton } from "@/components/admin/ui";
import { requireAdmin } from "@/server/admin/auth";
import { emptyProduct } from "@/server/admin/product-defaults";
import { listCategoriesForAdmin } from "@/server/admin/queries";

export const metadata: Metadata = { title: "Add product" };

export default function NewProductPage() {
  return (
    <Suspense fallback={<Skeleton rows={6} />}>
      <NewProduct />
    </Suspense>
  );
}

async function NewProduct() {
  await requireAdmin("products:write");
  const categories = await listCategoriesForAdmin();
  return (
    <>
      <PageTitle back={{ href: "/admin/products", label: "Products" }} title="Add product" description="You can add photos after creating the product." />
      <ProductForm defaults={emptyProduct(categories[0]?.id)} categories={categories} canDelete={false} />
    </>
  );
}
