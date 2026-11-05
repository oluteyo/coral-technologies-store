import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Phone } from "lucide-react";
import { PaymentControls, StaffNotes, StatusControls } from "@/components/admin/order-controls";
import { OrderStatusBadge, PaymentBadge, orderStatusShort } from "@/components/admin/status";
import { Badge, formatDateTime, PageTitle, Panel, Skeleton } from "@/components/admin/ui";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";
import { can } from "@/lib/auth/permissions";
import { formatKes } from "@/lib/catalog/format";
import { formatKenyanPhone } from "@/lib/orders/phone";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { requireAdmin } from "@/server/admin/auth";
import { getOrderForAdmin } from "@/server/admin/queries";

export const metadata: Metadata = { title: "Order" };

const methodLabels: Record<string, string> = { mpesa: "M-Pesa", cash: "Cash", bank_transfer: "Bank transfer", card: "Card", other: "Other" };

export default function OrderPage({ params }: PageProps<"/admin/orders/[id]">) {
  return (
    <Suspense fallback={<Skeleton rows={6} />}>
      <OrderDetail params={params} />
    </Suspense>
  );
}

async function OrderDetail({ params }: { params: PageProps<"/admin/orders/[id]">["params"] }) {
  const user = await requireAdmin("orders:read");
  const order = await getOrderForAdmin((await params).id);
  if (!order) notFound();

  const paidKes = order.payments.filter((p) => p.status === "succeeded").reduce((s, p) => s + p.amountKes, 0);
  const firstName = order.customerName.split(" ")[0];
  const chat = buildWhatsAppUrl(order.customerPhone, `Hello ${firstName}, this is Coral Technologies about your order ${order.reference}. `);

  return (
    <>
      <PageTitle
        back={{ href: "/admin/orders", label: "Orders" }}
        title={`Order ${order.reference}`}
        description={`Placed ${formatDateTime(order.createdAt)}`}
        actions={
          <span className="flex items-center gap-2">
            <OrderStatusBadge status={order.status} />
            <PaymentBadge status={order.paymentStatus} />
          </span>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          <Panel title="Items">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-ink-subtle">
                <tr>
                  <th scope="col" className="pb-2 font-medium">Product</th>
                  <th scope="col" className="pb-2 text-right font-medium">Qty</th>
                  <th scope="col" className="pb-2 text-right font-medium">Price</th>
                  <th scope="col" className="pb-2 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {order.items.map((i) => {
                  const stock = i.productId ? order.stockByProduct[i.productId] : undefined;
                  const short = order.status === "pending" && stock !== undefined && stock < i.quantity;
                  return (
                    <tr key={i.id}>
                      <td className="py-2.5 pr-2">
                        {i.productId ? (
                          <Link href={`/admin/products/${i.productId}`} className="font-medium text-brand-navy hover:underline">{i.productName}</Link>
                        ) : (
                          <span className="font-medium text-ink-muted">{i.productName} (deleted)</span>
                        )}
                        {order.status === "pending" && stock !== undefined ? (
                          <span className="ml-2">{short ? <Badge tone="red">Only {stock} in stock</Badge> : <Badge>{stock} in stock</Badge>}</span>
                        ) : null}
                      </td>
                      <td className="tabular py-2.5 text-right">{i.quantity}</td>
                      <td className="tabular py-2.5 text-right">{formatKes(i.unitPriceKes)}</td>
                      <td className="tabular py-2.5 text-right font-semibold">{formatKes(i.lineTotalKes)}</td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="tabular text-sm">
                <tr><td colSpan={3} className="pt-3 text-right text-ink-muted">Subtotal</td><td className="pt-3 text-right">{formatKes(order.subtotalKes)}</td></tr>
                <tr><td colSpan={3} className="text-right text-ink-muted">{order.fulfilmentMethod === "delivery" ? "Delivery" : "Collection"}</td><td className="text-right">{order.deliveryFeeKes ? formatKes(order.deliveryFeeKes) : "Free"}</td></tr>
                <tr><td colSpan={3} className="pt-1 text-right font-bold text-brand-navy">Total</td><td className="pt-1 text-right font-extrabold text-brand-navy">{formatKes(order.totalKes)}</td></tr>
              </tfoot>
            </table>
          </Panel>

          {can(user.role, "orders:update") ? (
            <Panel title="Update status">
              <StatusControls orderId={order.id} status={order.status} />
            </Panel>
          ) : null}

          <Panel title={`Payments · ${formatKes(paidKes)} of ${formatKes(order.totalKes)} received`}>
            {order.payments.length ? (
              <ul className="mb-4 divide-y divide-line text-sm">
                {order.payments.map((p) => (
                  <li key={p.id} className="flex flex-wrap justify-between gap-2 py-2">
                    <span>
                      {methodLabels[p.method]} {p.providerReference ? <span className="tabular font-medium">{p.providerReference}</span> : null}
                      <span className="block text-xs text-ink-subtle">{formatDateTime(p.createdAt)}</span>
                    </span>
                    <span className="tabular font-semibold">{formatKes(p.amountKes)}</span>
                  </li>
                ))}
              </ul>
            ) : null}
            {can(user.role, "payments:record") ? (
              <PaymentControls orderId={order.id} balanceKes={Math.max(0, order.totalKes - paidKes)} paymentStatus={order.paymentStatus} orderStatus={order.status} />
            ) : null}
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Customer">
            <p className="font-semibold text-ink">{order.customerName}</p>
            <p className="tabular text-sm text-ink-muted">{formatKenyanPhone(order.customerPhone)}</p>
            {order.customerEmail ? <p className="text-sm text-ink-muted">{order.customerEmail}</p> : null}
            <p className="mt-1 text-xs text-ink-subtle">
              {order.customerOrderCount === 1 ? "First order" : `${order.customerOrderCount} orders from this number`}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <a href={chat} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-whatsapp px-3 text-sm font-semibold text-white hover:bg-whatsapp-hover">
                <WhatsAppIcon className="size-4" /> WhatsApp
              </a>
              <a href={`tel:+${order.customerPhone}`} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line px-3 text-sm font-semibold text-brand-navy hover:border-brand-blue">
                <Phone className="size-4" aria-hidden="true" /> Call
              </a>
            </div>
            <dl className="mt-4 space-y-2 border-t border-line pt-3 text-sm">
              <div>
                <dt className="text-xs text-ink-subtle">{order.fulfilmentMethod === "delivery" ? "Deliver to" : "Fulfilment"}</dt>
                <dd>{order.fulfilmentMethod === "delivery" ? order.deliveryLocation : "Collect from shop"}</dd>
              </div>
              {order.instructions ? (
                <div>
                  <dt className="text-xs text-ink-subtle">Customer instructions</dt>
                  <dd className="whitespace-pre-line">{order.instructions}</dd>
                </div>
              ) : null}
            </dl>
          </Panel>

          {can(user.role, "orders:update") ? (
            <Panel title="Staff notes">
              <StaffNotes orderId={order.id} notes={order.staffNotes} />
            </Panel>
          ) : null}

          <Panel title="History">
            <ol className="space-y-3 text-sm">
              {order.events.map((e) => (
                <li key={e.id}>
                  <p className="text-ink">
                    {e.kind === "status"
                      ? `${orderStatusShort[e.fromValue as keyof typeof orderStatusShort] ?? e.fromValue} → ${orderStatusShort[e.toValue as keyof typeof orderStatusShort] ?? e.toValue}`
                      : e.kind === "payment"
                        ? `Payment: ${e.note ?? e.toValue}`
                        : (e.note ?? e.kind)}
                  </p>
                  {e.kind === "status" && e.note ? <p className="text-ink-muted">“{e.note}”</p> : null}
                  <p className="text-xs text-ink-subtle">
                    {formatDateTime(e.createdAt)}
                    {e.actorName ? ` · ${e.actorName}` : ""}
                  </p>
                </li>
              ))}
              <li>
                <p className="text-ink">Order placed on the website</p>
                <p className="text-xs text-ink-subtle">{formatDateTime(order.createdAt)}</p>
              </li>
            </ol>
          </Panel>
        </div>
      </div>
    </>
  );
}
