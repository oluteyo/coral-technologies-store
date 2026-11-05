"use client";

import { useSyncExternalStore } from "react";
import { MAX_CART_LINES, MAX_LINE_QUANTITY } from "@/lib/orders/checkout-schema";

/**
 * The cart lives in the visitor's browser (localStorage), so it survives
 * refreshes and later visits without an account. It stores only product
 * IDs and quantities; prices and stock are always fetched live from the
 * server, so an edited cart can't change what anything costs.
 */
export type CartLine = { productId: string; slug: string; quantity: number };

const KEY = "coral-cart-v1";
const EMPTY: CartLine[] = [];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

let lines: CartLine[] = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

function sanitize(value: unknown): CartLine[] {
  if (!Array.isArray(value)) return EMPTY;
  const seen = new Set<string>();
  const out: CartLine[] = [];
  for (const v of value) {
    if (!v || typeof v !== "object") continue;
    const { productId, slug, quantity } = v as Record<string, unknown>;
    if (typeof productId !== "string" || !UUID.test(productId) || seen.has(productId)) continue;
    if (typeof slug !== "string" || slug.length > 200) continue;
    if (typeof quantity !== "number" || !Number.isInteger(quantity) || quantity < 1) continue;
    seen.add(productId);
    out.push({ productId, slug, quantity: Math.min(quantity, MAX_LINE_QUANTITY) });
    if (out.length >= MAX_CART_LINES) break;
  }
  return out;
}

function read(): CartLine[] {
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? sanitize(JSON.parse(raw)) : EMPTY;
  } catch {
    return EMPTY; // storage blocked (private mode) or corrupted
  }
}

function write(next: CartLine[]) {
  lines = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage unavailable: the cart still works for this visit.
  }
  listeners.forEach((l) => l());
}

function ensureLoaded() {
  if (!loaded && typeof window !== "undefined") {
    loaded = true;
    lines = read();
    // Keep several open tabs in step.
    window.addEventListener("storage", (e) => {
      if (e.key === KEY) {
        lines = read();
        listeners.forEach((l) => l());
      }
    });
  }
}

function subscribe(listener: () => void) {
  ensureLoaded();
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  ensureLoaded();
  return lines;
}

/** During server rendering and hydration the cart is empty; it fills in right after. */
const getServerSnapshot = () => EMPTY;

export function useCart(): CartLine[] {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export const cart = {
  /** Adds to a line (capped at `max`). Returns the new quantity. */
  add(line: Omit<CartLine, "quantity">, quantity: number, max = MAX_LINE_QUANTITY): number {
    ensureLoaded();
    const cap = Math.min(max, MAX_LINE_QUANTITY);
    const existing = lines.find((l) => l.productId === line.productId);
    if (existing) {
      const q = Math.min(cap, existing.quantity + quantity);
      write(lines.map((l) => (l.productId === line.productId ? { ...l, quantity: q } : l)));
      return q;
    }
    if (lines.length >= MAX_CART_LINES) return 0;
    const q = Math.min(cap, quantity);
    write([...lines, { ...line, quantity: q }]);
    return q;
  },
  setQuantity(productId: string, quantity: number) {
    ensureLoaded();
    const q = Math.max(1, Math.min(MAX_LINE_QUANTITY, Math.floor(quantity)));
    write(lines.map((l) => (l.productId === productId ? { ...l, quantity: q } : l)));
  },
  remove(productId: string) {
    ensureLoaded();
    write(lines.filter((l) => l.productId !== productId));
  },
  clear() {
    ensureLoaded();
    write(EMPTY);
  },
};

export function cartCount(l: CartLine[]) {
  return l.reduce((n, x) => n + x.quantity, 0);
}
