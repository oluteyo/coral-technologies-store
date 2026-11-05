import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Search } from "lucide-react";
import { OrderStatusBadge, PaymentBadge } from "@/components/admin/status";
import { EmptyState, formatDateTime, inputClass, PageTitle, Skeleton } from "@/components/admin/ui";
import { formatKes } from "@/lib/catalog/format";
import { formatKenyanPhone } from "@/lib/orders/phone";
import { requireAdmin } from "@/server/admin/auth";
import { listOrders, type OrderFilter } from "@/server/admin/queries";

export const metadata: Metadata = { title: "Orders" };

const tabs: { value: OrderFilter | ""; label: string }[] = [
  { value: "pending", label: "New" },
  { value: "active", label: "In progress" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
  { value: "", label: "All" },
];
const filters = new Set<string>(["pending", "active", "confirmed", "processing", "shipped", "completed", "cancelled"]);

export default function OrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  return (
    <Suspense fallback={<Skeleton rows={8} />}>
      <Orders searchParams={searchParams} />
    </Suspense>
  );
}

async function Orders({ searchParams }: { searchParams: PageProps<"/admin/orders">["searchParams"] }) {
  await requireAdmin("orders:read");
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const q = one(sp.q)?.trim().slice(0, 60) || undefined;
  const statusRaw = one(sp.status) ?? "";
  const status = filters.has(statusRaw) ? (statusRaw as OrderFilter) : undefined;
  const page = Math.max(1, Math.min(1000, Number(one(sp.page)) || 1));
  const { rows, total, pageCount } = await listOrders({ q, status, page });

  const href = (p: Record<string, string | number | undefined>) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries({ q, status, ...p })) if (v !== undefined && v !== "" && !(k === "page" && Number(v) === 1)) u.set(k, String(v));
    const s = u.toString();
    return `/admin/orders${s ? `?${s}` : ""}`;
  };

  return (
    <>
      <PageTitle title="Orders" description="Orders placed on the website. Confirm with the customer before marking an order confirmed." />

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <nav aria-label="Order status" className="flex flex-wrap gap-1">
          {tabs.map((t) => {
            const active = (status ?? "") === t.value;
            return (
              <Link
                key={t.label}
                href={href({ status: t.value || undefined, page: 1 })}
                aria-current={active ? "page" : undefined}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium ${active ? "bg-brand-navy text-white" : "bg-surface text-ink-muted hover:text-brand-navy"}`}
              >
                {t.label}
              </Link>
            );
          })}
        </nav>
        <form role="search" className="relative w-full lg:w-80">
          {status ? <input type="hidden" name="status" value={status} /> : null}
          <label htmlFor="order-search" className="sr-only">
            Search orders
          </label>
          <input id="order-search" name="q" defaultValue={q} placeholder="Reference, name or phone" className={`${inputClass} pr-10`} />
          <button type="submit" aria-label="Search" className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-ink-subtle hover:text-brand-blue">
            <Search className="size-4" aria-hidden="true" />
          </button>
        </form>
      </div>

      {rows.length ? (
        <div className="overflow-x-auto rounded-xl border border-line bg-surface">
          <table className="w-full min-w-[44rem] text-sm">
            <thead className="border-b border-line bg-mist/60 text-left text-xs text-ink-subtle">
              <tr>
                <th scope="col" className="px-4 py-2.5 font-medium">Order</th>
                <th scope="col" className="px-4 py-2.5 font-medium">Customer</th>
                <th scope="col" className="px-4 py-2.5 font-medium">Items</th>
                <th scope="col" className="px-4 py-2.5 text-right font-medium">Total</th>
                <th scope="col" className="px-4 py-2.5 font-medium">Status</th>
                <th scope="col" className="px-4 py-2.5 font-medium">Payment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((r) => (
                <tr key={r.id} className="hover:bg-mist/50">
                  <td className="px-4 py-3">
                    <Link href={`/admin/orders/${r.id}`} className="tabular font-semibold text-brand-blue hover:underline">
                      {r.reference}
                    </Link>
                    <span className="block text-xs text-ink-subtle">{formatDateTime(r.createdAt)}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="block text-ink">{r.customerName}</span>
                    <span className="tabular block text-xs text-ink-subtle">{formatKenyanPhone(r.customerPhone)}</span>
                  </td>
                  <td className="px-4 py-3 text-ink-muted">
                    {r.itemCount} · {r.fulfilmentMethod === "delivery" ? "Delivery" : "Collection"}
                  </td>
                  <td className="tabular px-4 py-3 text-right font-semibold">{formatKes(r.totalKes)}</td>
                  <td className="px-4 py-3"><OrderStatusBadge status={r.status} /></td>
                  <td className="px-4 py-3"><PaymentBadge status={r.paymentStatus} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState>{q ? `No orders match “${q}”.` : "No orders here yet."}</EmptyState>
      )}

      {pageCount > 1 ? (
        <nav aria-label="Pages" className="mt-4 flex items-center justify-between text-sm">
          <span className="text-ink-muted">{total} orders</span>
          <span className="flex gap-2">
            {page > 1 ? <Link href={href({ page: page - 1 })} className="rounded-lg border border-line bg-surface px-3 py-1.5">Previous</Link> : null}
            <span className="px-2 py-1.5 text-ink-muted">Page {page} of {pageCount}</span>
            {page < pageCount ? <Link href={href({ page: page + 1 })} className="rounded-lg border border-line bg-surface px-3 py-1.5">Next</Link> : null}
          </span>
        </nav>
      ) : null}
    </>
  );
}
