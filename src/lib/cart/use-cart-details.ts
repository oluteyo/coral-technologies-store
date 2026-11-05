"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { getCartDetails, type CartDetails } from "@/app/actions/cart";
import type { CartProduct } from "@/server/catalog";
import { useCart, type CartLine } from "./store";

export type CartRow = {
  line: CartLine;
  product: CartProduct | null;
  /** Why this line can't be ordered as it is, if anything. */
  issue: null | "unavailable" | "sold_out" | "too_many";
  lineTotalKes: number;
};

export type CartView = {
  status: "loading" | "ready" | "error";
  rows: CartRow[];
  subtotalKes: number;
  itemCount: number;
  deliveryFeeKes: number;
  hasIssues: boolean;
  reload: () => void;
};

/**
 * Joins the cart in this browser with live prices and stock from the
 * server. Totals shown to the customer always come from this data.
 */
export function useCartDetails(): CartView {
  const lines = useCart();
  const [details, setDetails] = useState<(CartDetails & { ids: Set<string> }) | null>(null);
  const [status, setStatus] = useState<CartView["status"]>("loading");
  const [nonce, setNonce] = useState(0);

  // Refetch when the set of products changes (not on every quantity change).
  const idsKey = lines.map((l) => l.productId).sort().join(",");

  useEffect(() => {
    let cancelled = false;
    const ids = idsKey ? idsKey.split(",") : [];
    getCartDetails(ids)
      .then((d) => {
        if (cancelled) return;
        setDetails({ ...d, ids: new Set(ids) });
        setStatus("ready");
      })
      .catch(() => !cancelled && setStatus("error"));
    return () => {
      cancelled = true;
    };
  }, [idsKey, nonce]);

  const reload = useCallback(() => {
    setStatus("loading");
    setNonce((n) => n + 1);
  }, []);

  return useMemo(() => {
    const byId = new Map(details?.products.map((p) => [p.id, p]));
    const rows: CartRow[] = lines.map((line) => {
      const product = byId.get(line.productId) ?? null;
      const issue = !product
        ? "unavailable"
        : product.stockQuantity <= 0
          ? "sold_out"
          : line.quantity > product.stockQuantity
            ? "too_many"
            : null;
      return { line, product, issue, lineTotalKes: product && !issue ? product.priceKes * line.quantity : 0 };
    });
    const ok = rows.filter((r) => !r.issue);
    // Still loading if any line hasn't been looked up yet (e.g. added in another tab).
    const pending = !details || lines.some((l) => !details.ids.has(l.productId));
    return {
      status: lines.length === 0 ? "ready" : status === "error" ? "error" : pending ? "loading" : "ready",
      rows,
      subtotalKes: ok.reduce((s, r) => s + r.lineTotalKes, 0),
      itemCount: ok.reduce((s, r) => s + r.line.quantity, 0),
      deliveryFeeKes: details?.deliveryFeeKes ?? 0,
      hasIssues: rows.some((r) => r.issue),
      reload,
    };
  }, [lines, details, status, reload]);
}
