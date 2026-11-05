import type { Metadata } from "next";
import { CheckoutForm } from "@/components/checkout/checkout-form";
import { PageHeader } from "@/components/layout/page-header";
import { Container } from "@/components/ui/container";
import { getStoreSettings } from "@/server/store-settings";

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false },
};

export default async function CheckoutPage() {
  const settings = await getStoreSettings();
  return (
    <>
      <PageHeader
        title="Checkout"
        description="Tell us where the order should go. You'll send it to us on WhatsApp next."
        crumbs={[
          { href: "/cart", label: "Cart" },
          { href: "/checkout", label: "Checkout" },
        ]}
      />
      <Container className="py-8 sm:py-12">
        <CheckoutForm shopAddress={settings.addressLine} />
      </Container>
    </>
  );
}
