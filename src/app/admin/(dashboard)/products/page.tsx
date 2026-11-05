import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Plus, Search, Smartphone } from "lucide-react";
import { Badge, EmptyState, formatDate, inputClass, PageTitle, Skeleton } from "@/components/admin/ui";
import { buttonClasses } from "@/components/ui/button";
import { can } from "@/lib/auth/permissions";
import { conditionLabel, formatKes } from "@/lib/catalog/format";
import { requireAdmin } from "@/server/admin/auth";
import { listCategoriesForAdmin, listProductsForAdmin } from "@/server/admin/queries";

export const metadata: Metadata = { title: "Products" };

const shows = [
  { value: "all", label: "All" },
  { value: "published", label: "In shop" },
  { value: "hidden", label: "Hidden" },
  { value: "low", label: "Low stock" },
] as const;

export default function ProductsPage({ searchParams }: PageProps<"/admin/products">) {
  return (
    <Suspense fallback={<Skeleton rows={8} />}>
      <Products searchParams={searchParams} />
    </Suspense>
  );
}

async function Products({ searchParams }: { searchParams: PageProps<"/admin/products">["searchParams"] }) {
  const user = await requireAdmin("products:read");
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const q = one(sp.q)?.trim().slice(0, 60) || undefined;
  const show = shows.find((s) => s.value === one(sp.show))?.value ?? "all";
  const categoryId = /^[0-9a-f-]{36}$/i.test(one(sp.category) ?? "") ? one(sp.category) : undefined;
  const [{ rows, threshold }, cats] = await Promise.all([listProductsForAdmin({ q, show, categoryId }), listCategoriesForAdmin()]);
  const editable = can(user.role, "products:write");

  return (
    <>
      <PageTitle
        title="Products"
        description={editable ? "Everything in the catalogue, including hidden products." : "You can view products; the owner edits them."}
        actions={
          editable ? (
            <div className="flex flex-wrap gap-2">
              <Link href="/admin/products/new" className={buttonClasses("primary", "md")}><Plus className="size-4" aria-hidden="true" />Add product</Link>
              <Link href="/admin/products/new?kind=phone" className={buttonClasses("secondary", "md")}><Smartphone className="size-4" aria-hidden="true" />Add phone</Link>
            </div>
          ) : null
        }
      />
      {one(sp.deleted) === "1" ? <p role="status" className="mb-4 rounded-lg bg-green-100 px-3 py-2 text-sm text-green-900">Product deleted.</p> : null}

      <form role="search" className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative sm:w-72">
          <label htmlFor="product-search" className="sr-only">Search products</label>
          <input id="product-search" name="q" defaultValue={q} placeholder="Name, brand or model" className={`${inputClass} pr-10`} />
          <button type="submit" aria-label="Search" className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-ink-subtle">
            <Search className="size-4" aria-hidden="true" />
          </button>
        </div>
        <label htmlFor="category" className="sr-only">Category</label>
        <select id="category" name="category" defaultValue={categoryId ?? ""} className={`${inputClass} sm:w-52`}>
          <option value="">All categories</option>
          {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <label htmlFor="show" className="sr-only">Show</label>
        <select id="show" name="show" defaultValue={show} className={`${inputClass} sm:w-40`}>
          {shows.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        <button type="submit" className={buttonClasses("secondary", "md")}>Filter</button>
      </form>

      {rows.length ? (
        <div className="overflow-x-auto rounded-xl border border-line bg-surface">
          <table className="w-full min-w-[46rem] text-sm">
            <thead className="border-b border-line bg-mist/60 text-left text-xs text-ink-subtle">
              <tr>
                <th scope="col" className="px-4 py-2.5 font-medium">Product</th>
                <th scope="col" className="px-4 py-2.5 font-medium">Category</th>
                <th scope="col" className="px-4 py-2.5 text-right font-medium">Price</th>
                <th scope="col" className="px-4 py-2.5 text-right font-medium">Stock</th>
                <th scope="col" className="px-4 py-2.5 font-medium">Shop</th>
                <th scope="col" className="px-4 py-2.5 font-medium">Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((p) => (
                <tr key={p.id} className="hover:bg-mist/50">
                  <td className="px-4 py-3">
                    {editable ? (
                      <Link href={`/admin/products/${p.id}`} className="font-semibold text-brand-blue hover:underline">{p.name}</Link>
                    ) : (
                      <span className="font-semibold text-ink">{p.name}</span>
                    )}
                    <span className="block text-xs text-ink-subtle">
                      {p.brand}{conditionLabel(p.condition) ? ` · ${conditionLabel(p.condition)}` : ""} · {p.imageCount} photo{p.imageCount === 1 ? "" : "s"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-ink-muted">{p.categoryName}</td>
                  <td className="tabular px-4 py-3 text-right">
                    {formatKes(p.priceKes)}
                    {p.compareAtPriceKes ? <s className="block text-xs text-ink-subtle">{formatKes(p.compareAtPriceKes)}</s> : null}
                  </td>
                  <td className="tabular px-4 py-3 text-right">
                    {p.stock === 0 ? <Badge tone="red">0</Badge> : p.stock <= threshold ? <Badge tone="amber">{p.stock}</Badge> : p.stock}
                  </td>
                  <td className="px-4 py-3">
                    <span className="flex flex-wrap gap-1">
                      {p.isPublished ? <Badge tone="green">In shop</Badge> : <Badge>Hidden</Badge>}
                      {p.isFeatured ? <Badge tone="blue">Featured</Badge> : null}
                      {p.isSample ? <Badge tone="amber">Sample</Badge> : null}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-ink-muted">{formatDate(p.updatedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState>
          {q || show !== "all" || categoryId ? "No products match." : editable ? "No products yet. Choose “Add product” to list your first laptop." : "No products yet."}
        </EmptyState>
      )}
    </>
  );
}
