import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { Container } from "@/components/ui/container";
import { WishlistView } from "@/components/wishlist/wishlist-view";

export const metadata: Metadata = { title: "Wishlist", robots: { index: false } };

/** Saved products. Guests' lists stay in their browser; signed-in customers' lists are kept on their account too. */
export default function WishlistPage() {
  return (
    <>
      <PageHeader
        title="Your wishlist"
        description={
          <>
            Products you saved, with today&apos;s prices.{" "}
            <Link href="/account/login?next=/wishlist" className="font-semibold text-brand-blue hover:underline">
              Sign in
            </Link>{" "}
            to keep your list on every device.
          </>
        }
        crumbs={[{ href: "/wishlist", label: "Wishlist" }]}
      />
      <Container className="py-8 sm:py-12">
        <WishlistView />
      </Container>
    </>
  );
}
