import type { Metadata } from "next";
import { Suspense } from "react";
import { CategoryEditor } from "@/components/admin/category-editor";
import { PageTitle, Skeleton } from "@/components/admin/ui";
import { requireAdmin } from "@/server/admin/auth";
import { listCategoriesForAdmin } from "@/server/admin/queries";

export const metadata: Metadata = { title: "Categories" };

export default function CategoriesPage() {
  return (
    <Suspense fallback={<Skeleton rows={4} />}>
      <Categories />
    </Suspense>
  );
}

async function Categories() {
  await requireAdmin("categories:write");
  const categories = await listCategoriesForAdmin();
  return (
    <>
      <PageTitle title="Categories" description="How products are grouped in the shop menu. A category with products can be hidden but not deleted." />
      <CategoryEditor categories={categories} />
    </>
  );
}
