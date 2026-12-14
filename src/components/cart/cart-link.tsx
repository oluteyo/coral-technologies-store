"use client";

import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { badgeClass, HeaderIconLabel, headerIconClass, headerIconClassLight } from "@/components/layout/header-icon";
import { cartCount, useCart } from "@/lib/cart/store";

/** Header cart icon with the number of items in the cart. */
export function CartLink({ light = false }: { light?: boolean }) {
  const count = cartCount(useCart());
  return (
    <Link href="/cart" className={light ? headerIconClassLight : headerIconClass} aria-label={count ? `Cart, ${count} item${count === 1 ? "" : "s"}` : "Cart, empty"}>
      <HeaderIconLabel
        icon={<ShoppingBag className="size-[1.35rem]" aria-hidden="true" />}
        label="Cart"
        badge={count ? <span className={`${badgeClass} bg-brand-red-solid`}>{count > 99 ? "99+" : count}</span> : null}
      />
    </Link>
  );
}
