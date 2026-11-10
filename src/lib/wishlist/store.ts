"use client";

import { useSyncExternalStore } from "react";

/**
 * Saved products. Everyone's list lives in their browser (localStorage), so
 * guests can save products without an account. When a customer is signed
 * in, the list is also kept on their account (see wishlist-sync.tsx), so it
 * follows them to other devices.
 *
 * Only product IDs are stored; names, prices and stock are always loaded
 * live from the shop.
 */
const KEY = "coral-wishlist-v1";
export const MAX_WISHLIST = 48;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMPTY: string[] = [];

let ids: string[] = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();
/** Set while a customer is signed in: mirrors each change to their account. */
let remote: ((change: { add?: string; remove?: string }) => void) | null = null;

export function sanitizeIds(value: unknown): string[] {
  if (!Array.isArray(value)) return EMPTY;
  const out = [...new Set(value.filter((v): v is string => typeof v === "string" && UUID.test(v)))];
  return out.slice(0, MAX_WISHLIST);
}

function read(): string[] {
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? sanitizeIds(JSON.parse(raw)) : EMPTY;
  } catch {
    return EMPTY;
  }
}

function write(next: string[]) {
  ids = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage unavailable: the list still works for this visit.
  }
  listeners.forEach((l) => l());
}

function ensureLoaded() {
  if (!loaded && typeof window !== "undefined") {
    loaded = true;
    ids = read();
    window.addEventListener("storage", (e) => {
      if (e.key === KEY) {
        ids = read();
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

const getSnapshot = () => {
  ensureLoaded();
  return ids;
};
const getServerSnapshot = () => EMPTY;

/** Saved product IDs, newest first. Empty during server rendering. */
export function useWishlist(): string[] {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export const wishlist = {
  has(id: string) {
    ensureLoaded();
    return ids.includes(id);
  },
  /** Saves or un-saves a product. Returns true if it is now saved. */
  toggle(id: string): boolean {
    ensureLoaded();
    if (!UUID.test(id)) return false;
    if (ids.includes(id)) {
      write(ids.filter((x) => x !== id));
      remote?.({ remove: id });
      return false;
    }
    write([id, ...ids].slice(0, MAX_WISHLIST));
    remote?.({ add: id });
    return true;
  },
  remove(id: string) {
    ensureLoaded();
    write(ids.filter((x) => x !== id));
    remote?.({ remove: id });
  },
  /** Replaces the list (after merging with the account's list). */
  replace(next: string[]) {
    ensureLoaded();
    write(sanitizeIds(next));
  },
  /** Turns account mirroring on (signed in) or off (signed out). */
  connect(fn: typeof remote) {
    remote = fn;
  },
};
