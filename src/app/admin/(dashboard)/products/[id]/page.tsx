import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Copy, ExternalLink } from "lucide-react";
import { ProductForm } from "@/components/admin/product-form";
import { ProductPhotos } from "@/components/admin/product-photos";
import { Badge, PageTitle, Panel, Skeleton } from "@/components/admin/ui";
import { buttonClasses } from "@/components/ui/button";
import { uploadsConfigured } from "@/lib/storage/cloudinary-admin";
import { requireAdmin } from "@/server/admin/auth";
import { productToForm } from "@/server/admin/product-defaults";
import { getProductForEdit, listCategoriesForAdmin } from "@/server/admin/queries";
import { SHOP_KINDS } from "@/config/departments";

export const metadata: Metadata = { title: "Edit product" };

export default function EditProductPage({ params, searchParams }: PageProps<"/admin/products/[id]">) {
  return (
    <Suspense fallback={<Skeleton rows={6} />}>
      <EditProduct params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function EditProduct({
  params,
  searchParams,
}: {
  params: PageProps<"/admin/products/[id]">["params"];
  searchParams: PageProps<"/admin/products/[id]">["searchParams"];
}) {
  await requireAdmin("products:write");
  const [product, all] = await Promise.all([getProductForEdit((await params).id), listCategoriesForAdmin()]);
  if (!product) notFound();
  // The shop's departments, plus the product's own category if it's in a retired one.
  const categories = all.filter((c) => SHOP_KINDS.includes(c.kind) || c.id === product.categoryId);
  const created = (await searchParams).created === "1";

  return (
    <>
      <PageTitle
        back={{ href: "/admin/products", label: "Products" }}
        title={product.name}
        description={
          <span className="flex flex-wrap items-center gap-2">
            Stock: <strong className="tabular text-ink">{product.stockQuantity}</strong>
            <Link href="/admin/inventory" className="text-brand-blue hover:underline">Adjust in Inventory</Link>
            {product.isSample ? <Badge tone="amber">Sample listing</Badge> : null}
          </span>
        }
        actions={
          <div className="flex flex-wrap gap-2">
            {/* Same model, different RAM / storage / colour: its own listing, price and stock. */}
            <Link href={`/admin/products/new?from=${product.id}`} className={buttonClasses("secondary", "md")}>
              <Copy className="size-4" aria-hidden="true" /> Add another configuration
            </Link>
            {product.isPublished ? (
              <Link href={`/product/${product.slug}`} target="_blank" className={buttonClasses("secondary", "md")}>
                <ExternalLink className="size-4" aria-hidden="true" /> View in shop
              </Link>
            ) : null}
          </div>
        }
      />
      {created ? <p role="status" className="mb-4 rounded-lg bg-green-100 px-3 py-2 text-sm text-green-900">Product created. Now add some photos.</p> : null}

      <div className="space-y-6">
        <Panel title="Photos">
          <ProductPhotos productId={product.id} productName={product.name} photos={product.imageRefs} uploadsReady={uploadsConfigured()} />
        </Panel>
        <ProductForm productId={product.id} defaults={productToForm(product)} categories={categories} canDelete />
      </div>
    </>
  );
}
