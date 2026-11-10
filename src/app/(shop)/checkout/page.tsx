import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckoutForm } from "@/components/checkout/checkout-form";
import { PageHeader } from "@/components/layout/page-header";
import { Container } from "@/components/ui/container";
import { formatKenyanPhone } from "@/lib/orders/phone";
import { getCustomer } from "@/server/customer-auth";
import { listAddresses } from "@/server/customer-data";
import { getStoreSettings } from "@/server/store-settings";

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false },
};

export default function CheckoutPage() {
  return (
    <>
      <PageHeader
        title="Checkout"
        description="Three quick steps. Your order is saved, then sent to us on WhatsApp to confirm."
        crumbs={[
          { href: "/cart", label: "Cart" },
          { href: "/checkout", label: "Checkout" },
        ]}
      />
      <Container className="py-8 sm:py-12">
        <Suspense fallback={<div className="skeleton-delayed h-96 animate-pulse rounded-2xl bg-mist" aria-busy="true" aria-label="Loading checkout" />}>
          <Checkout />
        </Suspense>
      </Container>
    </>
  );
}

/** Signed-in customers get their details and saved addresses filled in. */
async function Checkout() {
  const [settings, customer] = await Promise.all([getStoreSettings(), getCustomer()]);
  const addresses = customer ? await listAddresses(customer.id).catch(() => []) : [];
  return (
    <CheckoutForm
      shopAddress={settings.addressLine}
      customer={customer ? { name: customer.name, email: customer.email, phone: customer.phone ? formatKenyanPhone(customer.phone) : "" } : undefined}
      addresses={addresses}
    />
  );
}
