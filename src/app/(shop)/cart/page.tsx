import type { Metadata } from "next";
import { CartView } from "@/components/cart/cart-view";
import { PageHeader } from "@/components/layout/page-header";
import { Container } from "@/components/ui/container";

export const metadata: Metadata = {
  title: "Your cart",
  robots: { index: false },
};

export default function CartPage() {
  return (
    <>
      <PageHeader title="Your cart" crumbs={[{ href: "/cart", label: "Cart" }]} />
      <Container className="py-8 sm:py-12">
        <CartView />
      </Container>
    </>
  );
}
