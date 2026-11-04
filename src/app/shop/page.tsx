import type { Metadata } from "next";
import { Suspense } from "react";
import { CatalogueEmpty } from "@/components/catalog/catalogue-empty";
import { PageHeader } from "@/components/layout/page-header";
import { Container } from "@/components/ui/container";
import { getStoreSettings } from "@/server/store-settings";

export const metadata: Metadata = {
  title: "Shop all products",
  description:
    "Browse Dell, HP and Lenovo laptops, desktop computers and accessories at Coral Technologies, Mithoo Mall.",
};

export default function ShopPage({ searchParams }: PageProps<"/shop">) {
  return (
    <>
      <PageHeader
        title="All products"
        description="Laptops, desktops and accessories from Coral Technologies."
        crumbs={[{ href: "/shop", label: "Shop" }]}
      />
      <Container className="py-10 sm:py-14">
        {/* The search text is only known per request, so it streams in. */}
        <Suspense fallback={<div className="h-40 animate-pulse rounded-2xl bg-mist" />}>
          <Results searchParams={searchParams} />
        </Suspense>
      </Container>
    </>
  );
}

async function Results({ searchParams }: { searchParams: PageProps<"/shop">["searchParams"] }) {
  const params = await searchParams;
  const raw = Array.isArray(params.q) ? params.q[0] : params.q;
  const query = raw?.trim().slice(0, 100) || undefined;
  const settings = await getStoreSettings();

  return (
    <>
      {query ? (
        <p className="mb-6 text-ink-muted">
          Search results for <strong className="text-brand-navy">&ldquo;{query}&rdquo;</strong>
        </p>
      ) : null}
      <CatalogueEmpty whatsappNumber={settings.whatsappNumber} query={query} />
    </>
  );
}
