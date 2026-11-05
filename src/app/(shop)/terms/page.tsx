import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { Container } from "@/components/ui/container";
import { Prose } from "@/components/ui/prose";
import { getStoreSettings } from "@/server/store-settings";

export const metadata: Metadata = {
  title: "Terms and conditions",
  description: "Terms for orders, pricing, delivery, warranty and repairs at Coral Technologies.",
};

export default async function TermsPage() {
  const s = await getStoreSettings();

  return (
    <>
      <PageHeader
        title="Terms and conditions"
        crumbs={[{ href: "/terms", label: "Terms and conditions" }]}
      />
      <Container className="py-10 sm:py-14">
        <Prose>
          <p className="!mt-0 text-sm">Last updated: 4 November 2026</p>
          <p>
            These terms apply to orders placed through this website with{" "}
            {s.storeName}, {s.addressLine}.
          </p>

          <h2>Prices</h2>
          <p>
            All prices are in Kenya shillings (KES). We work to keep prices and
            stock on the website accurate. If a price or item is listed in
            error, we will tell you before confirming your order, and you may
            cancel at no cost.
          </p>

          <h2>Orders</h2>
          <p>
            Placing an order on this website sends us a request and gives you
            an order reference. An order is only confirmed when our staff
            confirm availability and the total with you, by WhatsApp or phone.
            Opening WhatsApp from the checkout does not by itself confirm or
            pay for an order.
          </p>

          <h2>Payment</h2>
          <p>
            Payment arrangements are agreed when we confirm your order. We
            never ask for your M-Pesa PIN or card PIN.
          </p>

          <h2>Delivery and collection</h2>
          <p>
            You can collect from the shop or request delivery. Delivery cost and
            timing are agreed when we confirm your order. Please check the
            item when you receive it.
          </p>

          <h2>Condition and warranty</h2>
          <p>
            Each product listing describes the laptop and its specifications.
            Ask us about a unit&apos;s condition and warranty before you buy, and
            we&apos;ll tell you honestly. Warranty support is handled
            at the shop; keep your order reference or receipt. Warranty does not
            cover damage from drops, liquid, power surges or repairs carried
            out elsewhere.
          </p>

          <h2>Repairs</h2>
          <p>
            We tell you the cost of a repair before any work starts. See{" "}
            <Link href="/repairs">repairs and services</Link>.
          </p>

          <h2>Questions</h2>
          <p>
            Call <a href={`tel:${s.phoneE164}`}>{s.phoneDisplay}</a> or{" "}
            <Link href="/contact">contact us</Link>.
          </p>
        </Prose>
      </Container>
    </>
  );
}
