import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AlertTriangle, PackageX } from "lucide-react";
import { OrderStatusBadge, PaymentBadge } from "@/components/admin/status";
import { Badge, EmptyState, formatDateTime, PageTitle, Panel, Skeleton } from "@/components/admin/ui";
import { can } from "@/lib/auth/permissions";
import { formatKes } from "@/lib/catalog/format";
import { requireAdmin } from "@/server/admin/auth";
import { getOverview } from "@/server/admin/queries";

export const metadata: Metadata = { title: "Overview" };

export default function OverviewPage({ searchParams }: PageProps<"/admin">) {
  return (
    <Suspense fallback={<Skeleton rows={6} />}>
      <Overview searchParams={searchParams} />
    </Suspense>
  );
}

async function Overview({ searchParams }: { searchParams: PageProps<"/admin">["searchParams"] }) {
  const user = await requireAdmin("orders:read");
  const denied = (await searchParams).denied === "1";
  const o = await getOverview();
  const stats = [
    { label: "New orders", value: o.byStatus.pending ?? 0, href: "/admin/orders?status=pending", highlight: (o.byStatus.pending ?? 0) > 0 },
    { label: "In progress", value: (o.byStatus.confirmed ?? 0) + (o.byStatus.processing ?? 0) + (o.byStatus.shipped ?? 0), href: "/admin/orders?status=active" },
    { label: "Completed", value: o.byStatus.completed ?? 0, href: "/admin/orders?status=completed" },
    { label: "All orders", value: o.totalOrders, href: "/admin/orders" },
    { label: "Products", value: o.totalProducts, href: "/admin/products" },
    { label: "Low stock", value: o.lowStock.length, href: "/admin/inventory?show=low", highlight: o.lowStock.length > 0 },
  ];

  return (
    <>
      <PageTitle title={`Hello, ${user.name.split(" ")[0]}`} description="What needs attention at the shop today." />
      {denied ? (
        <p role="alert" className="mb-6 flex items-center gap-2 rounded-lg bg-amber-100 px-4 py-3 text-sm text-amber-900">
          <AlertTriangle className="size-4" aria-hidden="true" />
          That page is for the owner. Ask the owner if you need access.
        </p>
      ) : null}

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {stats.map((s) => (
          <li key={s.label}>
            <Link
              href={s.href}
              className={`block rounded-xl border bg-surface p-4 hover:border-brand-blue ${s.highlight ? "border-amber-400" : "border-line"}`}
            >
              <p className="text-sm text-ink-muted">{s.label}</p>
              <p className="tabular mt-1 font-wide text-2xl font-extrabold text-brand-navy">{s.value}</p>
            </Link>
          </li>
        ))}
      </ul>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Panel title="Recent orders" actions={<Link href="/admin/orders" className="text-sm font-semibold text-brand-blue hover:underline">All orders</Link>}>
          {o.recent.length ? (
            <ul className="-my-2 divide-y divide-line">
              {o.recent.map((r) => (
                <li key={r.id}>
                  <Link href={`/admin/orders/${r.id}`} className="flex flex-wrap items-center justify-between gap-2 py-2.5 hover:bg-mist/60">
                    <span className="min-w-0">
                      <span className="tabular font-semibold text-brand-navy">{r.reference}</span>{" "}
                      <span className="text-sm text-ink-muted">{r.customerName}</span>
                      <span className="block text-xs text-ink-subtle">{formatDateTime(r.createdAt)}</span>
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="tabular text-sm font-semibold">{formatKes(r.totalKes)}</span>
                      <OrderStatusBadge status={r.status} />
                      <PaymentBadge status={r.paymentStatus} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState>No orders yet. Orders placed on the website appear here.</EmptyState>
          )}
        </Panel>

        <Panel
          title={`Low stock (${o.threshold} or fewer)`}
          actions={can(user.role, "inventory:read") ? <Link href="/admin/inventory" className="text-sm font-semibold text-brand-blue hover:underline">Inventory</Link> : null}
        >
          {o.lowStock.length ? (
            <ul className="-my-2 divide-y divide-line">
              {o.lowStock.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-2 py-2.5">
                  <span className="min-w-0 truncate text-sm text-ink">{p.name}</span>
                  {p.stock === 0 ? (
                    <Badge tone="red">
                      <PackageX className="mr-1 size-3" aria-hidden="true" />
                      Out of stock
                    </Badge>
                  ) : (
                    <Badge tone="amber">{p.stock} left</Badge>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState>Nothing is running low.</EmptyState>
          )}
        </Panel>
      </div>
    </>
  );
}
