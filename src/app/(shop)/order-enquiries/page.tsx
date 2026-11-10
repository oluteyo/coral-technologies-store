import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { buttonClasses } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Prose } from "@/components/ui/prose";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { getStoreSettings } from "@/server/store-settings";

export const metadata: Metadata = {
  title: "Order enquiries",
  description: "Check on an order you placed with Coral Technologies.",
  alternates: { canonical: "/order-enquiries" },
};

export default async function OrderEnquiriesPage() {
  const s = await getStoreSettings();
  return (
    <>
      <PageHeader title="Order enquiries" crumbs={[{ href: "/order-enquiries", label: "Order enquiries" }]} />
      <Container className="py-10 sm:py-14">
        <Prose>
          <p className="!mt-0 text-lg text-ink">Every order gets a reference that starts with CT-, for example CT-7KQ2PX.</p>
          <ul>
            <li>
              <strong>Your order page:</strong> the confirmation page shown after you placed the order has its own private link.
              Keep it to check the status at any time.
            </li>
            <li>
              <strong>With an account:</strong> orders placed while signed in are listed under{" "}
              <Link href="/account/orders">Your orders</Link>.
            </li>
            <li>
              <strong>Ask us:</strong> send your reference on WhatsApp or call {s.phoneDisplay}.
            </li>
          </ul>
        </Prose>
        <a
          href={buildWhatsAppUrl(s.whatsappNumber, "Hello Coral Technologies, I'm asking about my order. Reference: CT-")}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonClasses("whatsapp", "lg", "mt-8")}
        >
          <WhatsAppIcon /> Ask about my order
        </a>
      </Container>
    </>
  );
}
