"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Heart, ShoppingBag } from "lucide-react";
import { loadProductCards } from "@/app/actions/catalog";
import { ProductCard } from "@/components/catalog/product-card";
import { buttonClasses } from "@/components/ui/button";
import { cart, useCart } from "@/lib/cart/store";
import { useWishlist, wishlist } from "@/lib/wishlist/store";
import type { ProductCardData } from "@/server/catalog";

/** The wishlist page: saved products with live prices, each with "Add to cart" and "Remove". */
export function WishlistView() {
  const ids = useWishlist();
  const lines = useCart();
  const [cards, setCards] = useState<ProductCardData[] | null>(null);
  const key = ids.join(",");

  useEffect(() => {
    let cancelled = false;
    const list = key ? key.split(",") : [];
    (list.length ? loadProductCards(list) : Promise.resolve([]))
      .then((c) => !cancelled && setCards(c))
      .catch(() => !cancelled && setCards([]));
    return () => {
      cancelled = true;
    };
  }, [key]);

  if (cards === null) {
    return (
      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4" aria-busy="true" aria-label="Loading your wishlist">
        {Array.from({ length: Math.max(1, Math.min(ids.length, 4)) }, (_, i) => (
          <div key={i} className="skeleton-delayed aspect-[3/4] animate-pulse rounded-xl bg-mist" />
        ))}
      </div>
    );
  }

  const shown = cards.filter((c) => ids.includes(c.id));
  if (!shown.length) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center py-8 text-center">
        <Heart className="size-12 text-ink-subtle" aria-hidden="true" />
        <h2 className="mt-4 font-wide text-xl font-bold text-brand-navy">Nothing saved yet</h2>
        <p className="mt-2 text-ink-muted">Tap the heart on any product to save it here.</p>
        <Link href="/shop" className={buttonClasses("dark", "lg", "mt-6")}>
          Browse products
        </Link>
      </div>
    );
  }

  return (
    <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
      {shown.map((p) => {
        const inCart = lines.find((l) => l.productId === p.id)?.quantity ?? 0;
        const canAdd = p.stockQuantity > 0 && inCart < Math.min(10, p.stockQuantity);
        return (
          <li key={p.id} className="flex flex-col gap-2">
            <div className="flex-1">
              <ProductCard product={p} />
            </div>
            <button
              type="button"
              disabled={!canAdd}
              onClick={() => cart.add({ productId: p.id, slug: p.slug }, 1, Math.min(10, p.stockQuantity))}
              className={buttonClasses("dark", "sm", "w-full")}
            >
              <ShoppingBag className="size-4" aria-hidden="true" />
              {p.stockQuantity <= 0 ? "Out of stock" : inCart ? `In cart (${inCart}) · add another` : "Add to cart"}
            </button>
            <button type="button" onClick={() => wishlist.remove(p.id)} className="text-sm font-semibold text-ink-muted hover:text-brand-red">
              Remove
            </button>
          </li>
        );
      })}
    </ul>
  );
}
