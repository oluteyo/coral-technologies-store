"use client";

import Link from "next/link";
import { Heart } from "lucide-react";
import { badgeClass, HeaderIconLabel, headerIconClass, headerIconClassLight } from "@/components/layout/header-icon";
import { useWishlist } from "@/lib/wishlist/store";

/** Header heart icon with the number of saved products. */
export function WishlistLink({ className = "", light = false }: { className?: string; light?: boolean }) {
  const count = useWishlist().length;
  return (
    <Link href="/wishlist" className={`${light ? headerIconClassLight : headerIconClass} ${className}`} aria-label={count ? `Wishlist, ${count} saved` : "Wishlist, nothing saved"}>
      <HeaderIconLabel
        icon={<Heart className="size-[1.35rem]" aria-hidden="true" />}
        label="Wishlist"
        badge={count ? <span className={`${badgeClass} bg-ink-fixed`}>{count > 99 ? "99+" : count}</span> : null}
      />
    </Link>
  );
}
