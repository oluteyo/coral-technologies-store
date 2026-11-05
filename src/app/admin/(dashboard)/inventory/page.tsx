import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { StockAdjustForm } from "@/components/admin/stock-adjust-form";
import { Badge, EmptyState, formatDateTime, PageTitle, Panel, Skeleton } from "@/components/admin/ui";
import { can } from "@/lib/auth/permissions";
import { requireAdmin } from "@/server/admin/auth";
import { getInventory } from "@/server/admin/queries";

export const metadata: Metadata = { title: "Inventory" };

const reasonLabels: Record<string, string> = {
  initial_stock: "Opening stock",
  restock: "New stock",
  sale: "Sold",
  customer_return: "Customer return",
  adjustment: "Correction",
  damaged: "Damaged",
  order_cancelled: "Order cancelled",
};

export default function InventoryPage({ searchParams }: PageProps<"/admin/inventory">) {
  return (
    <Suspense fallback={<Skeleton rows={8} />}>
      <Inventory searchParams={searchParams} />
    </Suspense>
  );
}

async function Inventory({ searchParams }: { searchParams: PageProps<"/admin/inventory">["searchParams"] }) {
  const user = await requireAdmin("inventory:read");
  const raw = (await searchParams).show;
  const show = raw === "low" || raw === "out" ? raw : "all";
  const [{ items, movements, threshold }, all] = await Promise.all([getInventory({ show }), getInventory({})]);

  return (
    <>
      <PageTitle title="Inventory" description="Stock changes only through this page, order confirmations and cancellations, so the history always adds up." />

      {can(user.role, "inventory:adjust") ? (
        <Panel title="Adjust stock" className="mb-6">
          <StockAdjustForm products={all.items.map((i) => ({ id: i.id, name: i.name, stock: i.stock }))} />
        </Panel>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[1fr_1fr]">
        <Panel
          title="Stock levels"
          actions={
            <nav aria-label="Filter stock" className="flex gap-1 text-sm">
              {(["all", "low", "out"] as const).map((s) => (
                <Link key={s} href={s === "all" ? "/admin/inventory" : `/admin/inventory?show=${s}`} aria-current={show === s ? "page" : undefined} className={`rounded-md px-2 py-1 ${show === s ? "bg-brand-navy text-white" : "text-ink-muted hover:text-brand-navy"}`}>
                  {s === "all" ? "All" : s === "low" ? `Low (≤${threshold})` : "Out"}
                </Link>
              ))}
            </nav>
          }
        >
          {items.length ? (
            <ul className="-my-2 divide-y divide-line">
              {items.map((i) => (
                <li key={i.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span className="min-w-0">
                    <span className="block truncate text-ink">{i.name}</span>
                    <span className="text-xs text-ink-subtle">{i.brand}{i.isPublished ? "" : " · hidden"}{i.isSample ? " · sample" : ""}</span>
                  </span>
                  {i.stock === 0 ? <Badge tone="red">Out of stock</Badge> : i.stock <= threshold ? <Badge tone="amber">{i.stock}</Badge> : <span className="tabular font-semibold">{i.stock}</span>}
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState>{show === "all" ? "No products yet." : "Nothing here. Good."}</EmptyState>
          )}
        </Panel>

        <Panel title="Recent stock changes">
          {movements.length ? (
            <ul className="-my-2 divide-y divide-line">
              {movements.map((m) => (
                <li key={m.id} className="flex items-start justify-between gap-3 py-2.5 text-sm">
                  <span className="min-w-0">
                    <span className="block truncate text-ink">{m.productName}</span>
                    <span className="block text-xs text-ink-subtle">
                      {reasonLabels[m.reason] ?? m.reason}
                      {m.note ? ` · ${m.note}` : ""}
                    </span>
                    <span className="block text-xs text-ink-subtle">{formatDateTime(m.createdAt)}{m.actorName ? ` · ${m.actorName}` : ""}</span>
                  </span>
                  <span className={`tabular shrink-0 font-bold ${m.quantityChange > 0 ? "text-green-700" : "text-brand-red"}`}>
                    {m.quantityChange > 0 ? `+${m.quantityChange}` : m.quantityChange}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState>No stock changes yet.</EmptyState>
          )}
        </Panel>
      </div>
    </>
  );
}
