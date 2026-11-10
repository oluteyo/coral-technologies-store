import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { Container } from "@/components/ui/container";
import { Prose } from "@/components/ui/prose";
import { formatKes } from "@/lib/catalog/format";
import { getStoreSettings } from "@/server/store-settings";

export const metadata: Metadata = {
  title: "Delivery and collection",
  description: "Collect your order free from Coral Technologies at Mithoo Business Centre, or have it delivered.",
  alternates: { canonical: "/delivery" },
};

export default async function DeliveryPage() {
  const s = await getStoreSettings();
  return (
    <>
      <PageHeader title="Delivery and collection" crumbs={[{ href: "/delivery", label: "Delivery and collection" }]} />
      <Container className="py-10 sm:py-14">
        <Prose>
          <h2 className="!mt-0">Store pickup (free)</h2>
          <p>
            Choose <strong>Store pickup</strong> at checkout and collect from Coral Technologies, {s.addressLine}. We confirm on
            WhatsApp when your order is ready, so you don&apos;t make a wasted trip.
          </p>
          <h2>Delivery</h2>
          <p>
            Choose <strong>Delivery</strong> at checkout and give your county, town, estate or area, building or street, and any
            directions.{" "}
            {s.deliveryFeeKes > 0
              ? `The delivery fee is ${formatKes(s.deliveryFeeKes)}, shown in your order total before you place it.`
              : "We confirm the delivery cost with you on WhatsApp before you pay."}{" "}
            We confirm the delivery time with you on WhatsApp.
          </p>
          <h2>How ordering works</h2>
          <ol>
            <li>Add products to your cart and go to checkout.</li>
            <li>Enter your details and choose pickup or delivery.</li>
            <li>
              Press <strong>Place order on WhatsApp</strong>. Your order is saved with a reference and a WhatsApp message with
              the details opens.
            </li>
            <li>We confirm availability, the total and payment with you. Nothing is charged on the website.</li>
          </ol>
          <p>
            Questions about an order you&apos;ve placed? See <Link href="/order-enquiries">order enquiries</Link>.
          </p>
        </Prose>
      </Container>
    </>
  );
}
