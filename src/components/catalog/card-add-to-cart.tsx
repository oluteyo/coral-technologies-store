"use client";

import { Check, ShoppingCart } from "lucide-react";
import { useState } from "react";
import { cart } from "@/lib/cart/store";

export function CardAddToCart({
  productId,
  slug,
  productName,
  stock,
}: {
  productId: string;
  slug: string;
  productName: string;
  stock: number;
}) {
  const [added, setAdded] = useState(false);
  const max = Math.min(10, stock);

  return (
    <button
      type="button"
      disabled={max <= 0}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        cart.add({ productId, slug }, 1, max);
        setAdded(true);
        window.setTimeout(() => setAdded(false), 1800);
      }}
      className="relative z-20 mt-3 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-brand-red-solid px-3 text-sm font-bold text-white transition-colors hover:bg-brand-red disabled:cursor-not-allowed disabled:bg-fog disabled:text-ink-subtle"
      aria-label={max <= 0 ? productName + " is out of stock" : "Add " + productName + " to cart"}
    >
      {max <= 0 ? (
        "Out of stock"
      ) : added ? (
        <>
          <Check className="size-4" aria-hidden="true" /> Added
        </>
      ) : (
        <>
          <ShoppingCart className="size-4" aria-hidden="true" /> Add to cart
        </>
      )}
    </button>
  );
}