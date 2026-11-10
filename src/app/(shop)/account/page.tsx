import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AccountShell, AccountSkeleton } from "@/components/account/account-shell";
import { ProfileForm } from "@/components/account/profile-form";
import { formatKes } from "@/lib/catalog/format";
import { orderStatusLabels } from "@/lib/orders/labels";
import { formatKenyanPhone } from "@/lib/orders/phone";
import { requireCustomer } from "@/server/customer-auth";
import { listAddresses, listOrders } from "@/server/customer-data";

export const metadata: Metadata = { title: "Your account", robots: { index: false } };

export default function AccountPage() {
  return (
    <Suspense fallback={<AccountSkeleton />}>
      <Overview />
    </Suspense>
  );
}

async function Overview() {
  const c = await requireCustomer("/account");
  const [orders, addresses] = await Promise.all([listOrders(c.id), listAddresses(c.id)]);
  const recent = orders.slice(0, 3);

  return (
    <AccountShell title={`Hello, ${c.name.split(" ")[0]}`} active="/account" name={c.name}>
      <div className="space-y-10">
        <section aria-labelledby="recent-orders">
          <div className="flex items-end justify-between">
            <h2 id="recent-orders" className="font-wide text-lg font-bold text-brand-navy-deep">
              Recent orders
            </h2>
            {orders.length ? (
              <Link href="/account/orders" className="text-sm font-semibold text-brand-blue hover:underline">
                All orders ({orders.length})
              </Link>
            ) : null}
          </div>
          {recent.length ? (
            <ul className="mt-4 divide-y divide-line rounded-xl border border-line">
              {recent.map((o) => (
                <li key={o.reference}>
                  <Link href={`/account/orders/${o.reference}`} className="flex items-center justify-between gap-4 p-4 hover:bg-paper">
                    <span>
                      <span className="tabular block font-semibold text-brand-navy">{o.reference}</span>
                      <span className="block text-sm text-ink-muted">{o.items.map((i) => i.productName).join(", ")}</span>
                    </span>
                    <span className="shrink-0 text-right text-sm">
                      <span className="tabular block font-semibold">{formatKes(o.totalKes)}</span>
                      <span className="block text-ink-muted">{orderStatusLabels[o.status].label}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 rounded-xl border border-dashed border-line p-5 text-ink-muted">
              No orders yet. Orders you place while signed in appear here.{" "}
              <Link href="/shop" className="font-semibold text-brand-blue hover:underline">
                Start shopping
              </Link>
            </p>
          )}
        </section>

        <section aria-labelledby="profile-heading">
          <h2 id="profile-heading" className="font-wide text-lg font-bold text-brand-navy-deep">
            Your details
          </h2>
          <div className="mt-4 rounded-xl border border-line p-5">
            <ProfileForm name={c.name} phone={c.phone ? formatKenyanPhone(c.phone) : ""} email={c.email} />
          </div>
        </section>

        <section aria-labelledby="addr-heading">
          <div className="flex items-end justify-between">
            <h2 id="addr-heading" className="font-wide text-lg font-bold text-brand-navy-deep">
              Saved addresses
            </h2>
            <Link href="/account/addresses" className="text-sm font-semibold text-brand-blue hover:underline">
              Manage
            </Link>
          </div>
          <p className="mt-3 text-ink-muted">
            {addresses.length
              ? addresses.map((a) => `${a.label} (${a.area}, ${a.town})`).join(" · ")
              : "No saved addresses yet. You can add one here or at checkout."}
          </p>
        </section>
      </div>
    </AccountShell>
  );
}
