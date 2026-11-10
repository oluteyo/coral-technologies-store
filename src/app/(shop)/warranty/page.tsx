import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { Container } from "@/components/ui/container";
import { Prose } from "@/components/ui/prose";
import { repairQuotePromise } from "@/config/services";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { getStoreSettings } from "@/server/store-settings";

export const metadata: Metadata = {
  title: "Warranty information",
  description: "How warranty works for products bought from Coral Technologies, and how to make a claim.",
  alternates: { canonical: "/warranty" },
};

export default async function WarrantyPage() {
  const s = await getStoreSettings();
  return (
    <>
      <PageHeader title="Warranty information" crumbs={[{ href: "/warranty", label: "Warranty" }]} />
      <Container className="py-10 sm:py-14">
        <Prose>
          <p className="!mt-0 text-lg text-ink">
            Warranty depends on the product. Each product page shows the warranty for that item, if it has one, and it is
            confirmed with you before you pay. If no warranty is listed, please ask us before you buy.
          </p>
          <h2>Making a claim</h2>
          <ul>
            <li>Keep your order reference (it starts with CT-) and the details we sent you.</li>
            <li>
              Contact us on WhatsApp or call {s.phoneDisplay}, describe the problem, and bring the item to the shop at{" "}
              {s.addressLine}.
            </li>
            <li>We check the item and tell you what is covered.</li>
          </ul>
          <h2>Repairs outside warranty</h2>
          <p>
            We repair laptops of all the brands we sell. {repairQuotePromise} See <Link href="/repairs">repairs and services</Link>.
          </p>
          <p>
            <a href={buildWhatsAppUrl(s.whatsappNumber, "Hello Coral Technologies, I have a warranty question. My order reference is: ")} target="_blank" rel="noopener noreferrer">
              Ask about warranty on WhatsApp
            </a>
          </p>
        </Prose>
      </Container>
    </>
  );
}
