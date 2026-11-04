import type { Metadata } from "next";
import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { buttonClasses } from "@/components/ui/button";
import { Container } from "@/components/ui/container";

export const metadata: Metadata = {
  title: "Your cart",
  robots: { index: false },
};

/** Stage 4 replaces this with the working cart. */
export default function CartPage() {
  return (
    <>
      <PageHeader title="Your cart" crumbs={[{ href: "/cart", label: "Cart" }]} />
      <Container className="py-14">
        <div className="mx-auto flex max-w-md flex-col items-center text-center">
          <ShoppingBag className="size-12 text-ink-subtle" aria-hidden="true" />
          <h2 className="mt-4 font-wide text-xl font-bold text-brand-navy">
            Your cart is empty
          </h2>
          <p className="mt-2 text-ink-muted">
            Browse the shop to find a laptop, desktop or accessory.
          </p>
          <Link href="/shop" className={buttonClasses("primary", "lg", "mt-6")}>
            Browse products
          </Link>
        </div>
      </Container>
    </>
  );
}
