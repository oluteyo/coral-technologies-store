"use client";

import { useEffect } from "react";
import { changeWishlist, syncWishlist } from "@/app/actions/account";
import { wishlist } from "@/lib/wishlist/store";

/** Fired after signing in or out, so the wishlist re-syncs without a reload. */
export const ACCOUNT_CHANGED = "coral:account-changed";

/**
 * Keeps the wishlist on the customer's account when they're signed in:
 * on page load (and after signing in) the browser's list is merged into the
 * account's, and each later change is sent to the account too.
 */
export function WishlistSync() {
  useEffect(() => {
    let active = true;
    const sync = () => {
      let local: string[] = [];
      try {
        local = JSON.parse(window.localStorage.getItem("coral-wishlist-v1") ?? "[]");
      } catch {
        local = [];
      }
      syncWishlist(Array.isArray(local) ? local : [])
        .then((r) => {
          if (!active) return;
          if (r.signedIn) {
            wishlist.replace(r.ids);
            wishlist.connect((change) => void changeWishlist(change).catch(() => {}));
          } else {
            wishlist.connect(null);
          }
        })
        .catch(() => {});
    };
    sync();
    window.addEventListener(ACCOUNT_CHANGED, sync);
    return () => {
      active = false;
      window.removeEventListener(ACCOUNT_CHANGED, sync);
    };
  }, []);
  return null;
}
