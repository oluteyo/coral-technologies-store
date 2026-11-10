import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AccountShell, AccountSkeleton } from "@/components/account/account-shell";
import { formatKes } from "@/lib/catalog/format";
import { orderStatusLabels, paymentStatusLabels } from "@/lib/orders/labels";
import { requireCustomer } from "@/server/customer-auth";
import { listOrders } from "@/server/customer-data";

export const metadata: Metadata = { title: "Your orders", robots: { index: false } };

const date = new Intl.DateTimeFormat("en-KE", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Nairobi" });

export default function OrdersPage() {
  return (
    <Suspense fallback={<AccountSkeleton />}>
      <Orders />
    </Suspense>
  );
}

async function Orders() {
  const c = await requireCustomer("/account/orders");
  const orders = await listOrders(c.id);
  return (
    <AccountShell title="Your orders" active="/account/orders" name={c.name}>
      {orders.length ? (
        <ul className="space-y-3">
          {orders.map((o) => (
            <li key={o.reference}>
              <Link href={`/account/orders/${o.reference}`} className="block rounded-xl border border-line p-4 hover:border-brand-navy/40 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="tabular font-semibold text-brand-navy">{o.reference}</p>
                    <p className="text-sm text-ink-muted">
                      {date.format(o.createdAt)} · {o.fulfilmentMethod === "delivery" ? "Delivery" : "Store pickup"}
                    </p>
                  </div>
                  <p className="tabular font-bold text-brand-navy">{formatKes(o.totalKes)}</p>
                </div>
                <p className="mt-2 text-sm text-ink">{o.items.map((i) => `${i.productName} × ${i.quantity}`).join(", ")}</p>
                <p className="mt-2 flex flex-wrap gap-2 text-xs">
                  <span className="rounded-full bg-brand-blue-soft px-2.5 py-1 font-semibold text-brand-blue">{orderStatusLabels[o.status].label}</span>
                  <span className="rounded-full bg-mist px-2.5 py-1 font-semibold text-brand-navy">{paymentStatusLabels[o.paymentStatus]}</span>
                </p>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-xl border border-dashed border-line p-6 text-ink-muted">
          No orders yet. Orders you place while signed in appear here. Orders placed as a guest can be checked from the link on
          their confirmation page.
        </p>
      )}
    </AccountShell>
  );
}
