import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { CheckCircle2, Clock, Phone, ShieldCheck } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";
import { formatKes } from "@/lib/catalog/format";
import { orderStatusLabels, paymentStatusLabels } from "@/lib/orders/labels";
import { formatKenyanPhone } from "@/lib/orders/phone";
import { buildOrderMessage } from "@/lib/orders/whatsapp-message";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { getOrderByAccessToken } from "@/server/orders";
import { getStoreSettings } from "@/server/store-settings";

export const metadata: Metadata = {
  title: "Your order",
  robots: { index: false, follow: false },
  // The link is private: don't pass it on to WhatsApp or other sites.
  referrer: "no-referrer",
};

export default function OrderPage({ params, searchParams }: PageProps<"/order/[token]">) {
  return (
    <Suspense fallback={<OrderSkeleton />}>
      <OrderDetails params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function OrderDetails({ params, searchParams }: Pick<PageProps<"/order/[token]">, "params" | "searchParams">) {
  // A customer's order is private and changes over time: always read it
  // fresh at request time, never prerender or cache it.
  await connection();
  const { token } = await params;
  const [order, settings] = await Promise.all([getOrderByAccessToken(token), getStoreSettings()]);
  if (!order) notFound();

  const status = orderStatusLabels[order.status];
  const message = buildOrderMessage(order, settings.addressLine);
  const whatsappUrl = buildWhatsAppUrl(settings.whatsappNumber, message);
  const isPending = order.status === "pending";
  const opened = (await searchParams).whatsapp === "opened";

  return (
    <>
      <div className="border-b border-line bg-mist">
        <Container className="py-8 sm:py-12">
          <p className="flex items-center gap-2 font-semibold text-whatsapp">
            <CheckCircle2 className="size-5" aria-hidden="true" />
            Order saved
          </p>
          <h1 className="mt-2 font-wider text-3xl font-extrabold text-brand-navy sm:text-4xl">
            Order <span className="tabular whitespace-nowrap">{order.reference}</span>
          </h1>
          <p className="mt-2 max-w-2xl text-ink-muted">
            Keep this reference. Quote it whenever you contact us about this order.
          </p>
        </Container>
      </div>

      <Container className="grid gap-8 py-8 sm:py-12 lg:grid-cols-[1fr_24rem] lg:items-start">
        <div className="space-y-8">
          {isPending ? (
            <section aria-labelledby="next-heading" className="rounded-2xl border-2 border-whatsapp/40 bg-surface p-5 sm:p-6">
              <h2 id="next-heading" className="font-wide text-xl font-extrabold text-brand-navy">
                Send your order to us on WhatsApp
              </h2>
              {opened ? (
                <p className="mt-2 rounded-lg bg-mist px-3 py-2 text-sm text-brand-navy">
                  WhatsApp opened in a new tab with your order. Press <strong>send</strong> there. If it didn&apos;t open, use the button below.
                </p>
              ) : null}
              <p className="mt-2 text-ink-muted">
                We&apos;ve prepared the message. Tap the button, then press <strong className="text-ink">send</strong>{" "}
                in WhatsApp. Opening WhatsApp alone doesn&apos;t send it.
              </p>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonClasses("whatsapp", "lg", "mt-5 w-full sm:w-auto")}
              >
                <WhatsAppIcon />
                Send order on WhatsApp
              </a>
              <p className="mt-4 flex items-start gap-2 text-sm text-ink-muted">
                <Phone className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>
                  No WhatsApp? Call{" "}
                  <a href={`tel:${settings.phoneE164}`} className="font-semibold text-brand-blue underline">
                    {settings.phoneDisplay}
                  </a>{" "}
                  and quote <strong className="tabular text-ink">{order.reference}</strong>.
                </span>
              </p>
            </section>
          ) : null}

          <section aria-labelledby="steps-heading">
            <h2 id="steps-heading" className="font-wide text-lg font-bold text-brand-navy">
              What happens next
            </h2>
            <ol className="mt-4 space-y-4">
              {[
                ["Order saved", `Your order ${order.reference} is in our system.`],
                ["You send it on WhatsApp", "So we can reply in the same chat."],
                [
                  "We confirm with you",
                  "We check availability and confirm the total, delivery or collection before anything is final.",
                ],
              ].map(([title, body], i) => (
                <li key={title} className="flex gap-3">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-navy text-sm font-bold text-white">
                    {i + 1}
                  </span>
                  <div>
                    <p className="font-semibold text-brand-navy">{title}</p>
                    <p className="text-sm text-ink-muted">{body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section aria-labelledby="details-heading">
            <h2 id="details-heading" className="font-wide text-lg font-bold text-brand-navy">
              Your details
            </h2>
            <dl className="mt-3 grid gap-px overflow-hidden rounded-xl border border-line bg-line text-sm sm:grid-cols-2">
              <Detail label="Name" value={order.customerName} />
              <Detail label="Phone" value={formatKenyanPhone(order.customerPhone)} />
              {order.customerEmail ? <Detail label="Email" value={order.customerEmail} /> : null}
              <Detail
                label={order.fulfilmentMethod === "delivery" ? "Delivery to" : "Collection"}
                value={order.fulfilmentMethod === "delivery" ? (order.deliveryLocation ?? "") : settings.addressLine}
              />
              {order.instructions ? <Detail label="Instructions" value={order.instructions} wide /> : null}
            </dl>
          </section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-40">
          <div className="rounded-2xl border border-line bg-mist p-5">
            <div className="flex items-start gap-2">
              <Clock className="mt-0.5 size-5 shrink-0 text-brand-blue" aria-hidden="true" />
              <div>
                <p className="font-semibold text-brand-navy">{status.label}</p>
                <p className="text-sm text-ink-muted">{status.help}</p>
              </div>
            </div>
            <ul className="mt-5 space-y-3 border-t border-line pt-4 text-sm">
              {order.items.map((item) => (
                <li key={item.productSlug} className="flex justify-between gap-3">
                  <span className="text-ink">
                    {item.productName} <span className="text-ink-subtle">× {item.quantity}</span>
                  </span>
                  <span className="tabular shrink-0 font-medium">{formatKes(item.lineTotalKes)}</span>
                </li>
              ))}
            </ul>
            <dl className="tabular mt-4 space-y-2 border-t border-line pt-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-ink-muted">Subtotal</dt>
                <dd>{formatKes(order.subtotalKes)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-muted">{order.fulfilmentMethod === "delivery" ? "Delivery" : "Collection"}</dt>
                <dd>{order.deliveryFeeKes ? formatKes(order.deliveryFeeKes) : "Free"}</dd>
              </div>
              <div className="flex justify-between border-t border-line pt-2 text-base">
                <dt className="font-bold text-brand-navy">Total</dt>
                <dd className="font-extrabold text-brand-navy">{formatKes(order.totalKes)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-muted">Payment</dt>
                <dd>{paymentStatusLabels[order.paymentStatus]}</dd>
              </div>
            </dl>
          </div>
          <p className="flex gap-2 text-xs leading-relaxed text-ink-muted">
            <ShieldCheck className="size-4 shrink-0 text-brand-blue" aria-hidden="true" />
            Payment is arranged when we confirm your order. We never ask for your M-Pesa PIN.
            This page&apos;s link is private; bookmark it to check your order later.
          </p>
          <Link href="/shop" className="block text-center text-sm font-semibold text-brand-blue hover:underline">
            Continue shopping
          </Link>
        </aside>
      </Container>
    </>
  );
}

function Detail({ label, value, wide }: { label: string; value: string; wide?: boolean }) {
  return (
    <div className={`bg-surface p-4 ${wide ? "sm:col-span-2" : ""}`}>
      <dt className="text-xs font-medium text-ink-subtle">{label}</dt>
      <dd className="mt-0.5 break-words whitespace-pre-line text-ink">{value}</dd>
    </div>
  );
}

function OrderSkeleton() {
  return (
    <Container className="py-12" aria-busy="true" aria-label="Loading your order">
      <div className="h-10 w-72 animate-pulse rounded-lg bg-mist" />
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_24rem]">
        <div className="h-64 animate-pulse rounded-2xl bg-mist" />
        <div className="h-64 animate-pulse rounded-2xl bg-mist" />
      </div>
    </Container>
  );
}
