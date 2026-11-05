import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { Container } from "@/components/ui/container";
import { Prose } from "@/components/ui/prose";
import { getStoreSettings } from "@/server/store-settings";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "How Coral Technologies collects, uses and protects your personal information.",
};

export default async function PrivacyPage() {
  const s = await getStoreSettings();

  return (
    <>
      <PageHeader title="Privacy policy" crumbs={[{ href: "/privacy", label: "Privacy policy" }]} />
      <Container className="py-10 sm:py-14">
        <Prose>
          <p className="!mt-0 text-sm">Last updated: 4 November 2026</p>
          <p>
            This policy explains what personal information {s.storeName}{" "}
            (&ldquo;we&rdquo;) collects through this website, why, and the
            choices you have. We handle personal data in line with Kenya&apos;s
            Data Protection Act, 2019.
          </p>

          <h2>What we collect</h2>
          <p>When you place an order or contact us, we collect:</p>
          <ul>
            <li>your name and phone number;</li>
            <li>your email address, if you choose to give it;</li>
            <li>your delivery location and delivery or collection preference;</li>
            <li>any instructions you add to your order;</li>
            <li>the products, quantities and prices in your order.</li>
          </ul>
          <p>
            Browsing the shop does not require an account. Your cart is stored
            in your own browser until you place an order.
          </p>

          <h2>How we use it</h2>
          <ul>
            <li>to confirm, prepare, deliver and support your order;</li>
            <li>to contact you about your order, repair or warranty claim;</li>
            <li>to keep sales and warranty records, as the law requires.</li>
          </ul>
          <p>We do not sell your personal information or use it for advertising.</p>

          <h2>WhatsApp</h2>
          <p>
            When you choose to message us on WhatsApp, that conversation also
            passes through WhatsApp, a service run by Meta under its own privacy
            policy. You decide what to send.
          </p>

          <h2>Who can see it</h2>
          <p>
            Only authorised Coral Technologies staff. We use trusted service
            providers to host the website and store data (hosting, database and
            image storage), who process it only to run this site.
          </p>

          <h2>How long we keep it</h2>
          <p>
            We keep order records for as long as needed for warranty support
            and to meet tax and accounting obligations, then delete them.
          </p>

          <h2>Your rights</h2>
          <p>
            You can ask us to show you the personal information we hold about
            you, correct it, or delete it where we are not required to keep it.
            Contact us on <a href={`tel:${s.phoneE164}`}>{s.phoneDisplay}</a> or
            visit the shop at {s.addressLine}.
          </p>
        </Prose>
      </Container>
    </>
  );
}
