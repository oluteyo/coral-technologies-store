"use client";

import { useEffect, useState } from "react";
import { loadProductCards } from "@/app/actions/catalog";
import { ProductRail } from "@/components/catalog/product-card";
import type { ProductCardData } from "@/server/catalog";

const KEY = "coral-recent-v1";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function readRecent(): string[] {
  try {
    const v = JSON.parse(window.localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && UUID.test(x)).slice(0, 12) : [];
  } catch {
    return [];
  }
}

/**
 * "Recently viewed": products this browser opened before, newest first
 * (kept only in this browser). Records the current product, then shows the
 * others with live prices. Hidden when there's nothing to show.
 */
export function RecentlyViewed({ productId }: { productId: string }) {
  const [items, setItems] = useState<ProductCardData[]>([]);

  useEffect(() => {
    const previous = readRecent().filter((id) => id !== productId);
    try {
      window.localStorage.setItem(KEY, JSON.stringify([productId, ...previous].slice(0, 12)));
    } catch {
      // Storage unavailable: nothing to remember.
    }
    let cancelled = false;
    if (previous.length) {
      loadProductCards(previous.slice(0, 10))
        .then((cards) => {
          if (!cancelled) setItems(cards);
        })
        .catch(() => {});
    }
    return () => {
      cancelled = true;
    };
  }, [productId]);

  if (!items.length) return null;
  return (
    <section aria-labelledby="recent-heading" className="py-10 sm:py-12">
      <h2 id="recent-heading" className="font-wide text-xl font-extrabold text-brand-navy-deep sm:text-2xl">
        Recently viewed
      </h2>
      <div className="mt-6">
        <ProductRail products={items} label="Recently viewed" />
      </div>
    </section>
  );
}
