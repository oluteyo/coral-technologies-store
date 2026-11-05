import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { Container } from "@/components/ui/container";
import { Prose } from "@/components/ui/prose";
import { getStoreSettings } from "@/server/store-settings";

export const metadata: Metadata = {
  title: "About us",
  description:
    "Coral Technologies sells laptops from all the major brands, desktops and accessories, with repairs and warranty support, from Mithoo Business Centre.",
};

export default async function AboutPage() {
  const s = await getStoreSettings();

  return (
    <>
      <PageHeader title="About Coral Technologies" crumbs={[{ href: "/about", label: "About us" }]} />
      <Container className="py-10 sm:py-14">
        <Prose>
          <p className="!mt-0 text-lg text-ink">
            Coral Technologies is a computer shop at {s.addressLine}. We sell
            laptops from all the major brands, desktop computers and accessories, and
            we repair and maintain the machines we sell.
          </p>
          <h2>What we sell</h2>
          <ul>
            <li>
              <strong>Laptops</strong> from Dell, HP, Lenovo, Apple, Asus, Acer,
              Microsoft Surface, MSI, Samsung, Toshiba, Huawei and more. Each
              listing describes the laptop and its specifications.
            </li>
            <li>
              <strong>Desktop computers</strong> for home and office.
            </li>
            <li>
              <strong>Accessories</strong> such as chargers, bags, mice and
              keyboards.
            </li>
          </ul>
          <h2>After you buy</h2>
          <p>
            We offer <Link href="/repairs">repairs, upgrades and maintenance</Link>,
            and handle warranty support for laptops bought from us at the
            same shop.
          </p>
          <h2>Talk to us</h2>
          <p>
            Call <a href={`tel:${s.phoneE164}`}>{s.phoneDisplay}</a> or{" "}
            <Link href="/contact">send us a message</Link>. You&apos;re welcome
            to visit the shop and see a laptop in person before you buy.
          </p>
        </Prose>
      </Container>
    </>
  );
}
