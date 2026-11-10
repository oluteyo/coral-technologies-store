import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AccountShell, AccountSkeleton } from "@/components/account/account-shell";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";
import { buttonClasses } from "@/components/ui/button";
import { formatKes } from "@/lib/catalog/format";
import { orderStatusLabels, paymentStatusLabels } from "@/lib/orders/labels";
import { formatKenyanPhone } from "@/lib/orders/phone";
import { buildOrderMessage } from "@/lib/orders/whatsapp-message";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { requireCustomer } from "@/server/customer-auth";
import { getAccountOrder } from "@/server/customer-data";
import { getStoreSettings } from "@/server/store-settings";

export const metadata: Metadata = { title: "Order details", robots: { index: false } };

const STEPS = ["pending", "confirmed", "processing", "shipped", "completed"] as const;

export default function AccountOrderPage({ params }: PageProps<"/account/orders/[reference]">) {
  return (
    <Suspense fallback={<AccountSkeleton />}>
      <Detail params={params} />
    </Suspense>
  );
}

async function Detail({ params }: Pick<PageProps<"/account/orders/[reference]">, "params">) {
  const { reference } = await params;
  const c = await requireCustomer(`/account/orders/${reference}`);
  const [order, settings] = await Promise.all([getAccountOrder(c.id, reference), getStoreSettings()]);
  if (!order) notFound(); // also when it belongs to someone else
  const reached = STEPS.indexOf(order.status as (typeof STEPS)[number]);

  return (
    <AccountShell title={`Order ${order.reference}`} active="/account/orders" name={c.name}>
      <div className="space-y-8">
        <section aria-label="Status" className="rounded-xl border border-line p-5">
          <p className="font-semibold text-brand-navy">{orderStatusLabels[order.status].label}</p>
          <p className="text-sm text-ink-muted">{orderStatusLabels[order.status].help}</p>
          {order.status !== "cancelled" ? (
            <ol className="mt-4 grid grid-cols-5 gap-1.5" aria-label="Progress">
              {STEPS.map((s, i) => (
                <li key={s} className="text-[0.7rem] text-ink-subtle">
                  <span className={`block h-1.5 rounded-full ${i <= reached ? "bg-brand-navy-deep" : "bg-line"}`} />
                  <span className={`mt-1.5 block ${i <= reached ? "font-semibold text-brand-navy" : ""}`}>{orderStatusLabels[s].label}</span>
                </li>
              ))}
            </ol>
          ) : null}
          <p className="mt-4 text-sm">
            Payment: <strong>{paymentStatusLabels[order.paymentStatus]}</strong>
          </p>
          {order.status === "pending" ? (
            <a
              href={buildWhatsAppUrl(settings.whatsappNumber, buildOrderMessage(order, settings.addressLine))}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonClasses("whatsapp", "md", "mt-4")}
            >
              <WhatsAppIcon /> Send order on WhatsApp
            </a>
          ) : null}
        </section>

        <section aria-labelledby="items-h">
          <h2 id="items-h" className="font-wide text-lg font-bold text-brand-navy-deep">
            Items
          </h2>
          <ul className="mt-3 divide-y divide-line rounded-xl border border-line text-sm">
            {order.items.map((i) => (
              <li key={i.productSlug} className="flex justify-between gap-3 p-4">
                <span>
                  <Link href={`/product/${i.productSlug}`} className="font-semibold text-brand-navy hover:underline">
                    {i.productName}
                  </Link>
                  <span className="block text-ink-muted">
                    {i.quantity} × {formatKes(i.unitPriceKes)}
                  </span>
                </span>
                <span className="tabular font-semibold">{formatKes(i.lineTotalKes)}</span>
              </li>
            ))}
          </ul>
          <dl className="tabular mt-3 ml-auto max-w-xs space-y-1.5 text-sm">
            <div className="flex justify-between">
              <dt className="text-ink-muted">Subtotal</dt>
              <dd>{formatKes(order.subtotalKes)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-ink-muted">{order.fulfilmentMethod === "delivery" ? "Delivery" : "Store pickup"}</dt>
              <dd>{order.deliveryFeeKes ? formatKes(order.deliveryFeeKes) : "Free"}</dd>
            </div>
            <div className="flex justify-between border-t border-line pt-1.5 font-bold text-brand-navy">
              <dt>Total</dt>
              <dd>{formatKes(order.totalKes)}</dd>
            </div>
          </dl>
        </section>

        <section aria-labelledby="who-h">
          <h2 id="who-h" className="font-wide text-lg font-bold text-brand-navy-deep">
            Details
          </h2>
          <dl className="mt-3 grid gap-px overflow-hidden rounded-xl border border-line bg-line text-sm sm:grid-cols-2">
            <div className="bg-surface p-4">
              <dt className="text-xs text-ink-subtle">Name</dt>
              <dd>{order.customerName}</dd>
            </div>
            <div className="bg-surface p-4">
              <dt className="text-xs text-ink-subtle">Phone</dt>
              <dd>{formatKenyanPhone(order.customerPhone)}</dd>
            </div>
            <div className="bg-surface p-4 sm:col-span-2">
              <dt className="text-xs text-ink-subtle">{order.fulfilmentMethod === "delivery" ? "Delivery to" : "Store pickup"}</dt>
              <dd>{order.fulfilmentMethod === "delivery" ? order.deliveryLocation : settings.addressLine}</dd>
            </div>
            {order.instructions ? (
              <div className="bg-surface p-4 sm:col-span-2">
                <dt className="text-xs text-ink-subtle">Notes</dt>
                <dd className="whitespace-pre-line">{order.instructions}</dd>
              </div>
            ) : null}
          </dl>
        </section>
      </div>
    </AccountShell>
  );
}
