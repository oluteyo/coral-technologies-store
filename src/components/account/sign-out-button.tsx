"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ACCOUNT_CHANGED } from "@/components/wishlist/wishlist-sync";
import { customerAuthClient } from "@/lib/customer-auth/client";
import { wishlist } from "@/lib/wishlist/store";

/**
 * Signs out and clears this browser's copy of the wishlist (it stays on the
 * account), so the next person on a shared computer doesn't see it.
 */
export function SignOutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await customerAuthClient.signOut().catch(() => {});
        wishlist.connect(null);
        wishlist.replace([]);
        window.dispatchEvent(new Event(ACCOUNT_CHANGED));
        router.replace("/");
        router.refresh();
      }}
      className="flex h-10 items-center rounded-full px-4 text-sm font-semibold whitespace-nowrap text-brand-red hover:bg-brand-red-soft lg:rounded-lg"
    >
      {busy ? "Signing out…" : "Sign out"}
    </button>
  );
}
