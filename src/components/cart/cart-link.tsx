"use client";

import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { cartCount, useCart } from "@/lib/cart/store";

/** Header cart icon with the number of items in the cart. */
export function CartLink() {
  const count = cartCount(useCart());
  return (
    <Link
      href="/cart"
      className="relative flex size-11 items-center justify-center rounded-full text-brand-navy hover:bg-mist"
      aria-label={count ? `Cart, ${count} item${count === 1 ? "" : "s"}` : "Cart, empty"}
    >
      <ShoppingBag className="size-[1.4rem]" aria-hidden="true" />
      {count ? (
        <span className="tabular absolute top-1 right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-red px-1 text-[0.7rem] font-bold text-white">
          {count > 99 ? "99+" : count}
        </span>
      ) : null}
    </Link>
  );
}
