"use client";

import Link from "next/link";
import { Heart } from "lucide-react";
import { useWishlist } from "@/lib/wishlist/store";

/** Header heart icon with the number of saved products. */
export function WishlistLink({ className = "" }: { className?: string }) {
  const count = useWishlist().length;
  return (
    <Link
      href="/wishlist"
      className={`relative flex size-11 items-center justify-center rounded-full text-brand-navy hover:bg-mist ${className}`}
      aria-label={count ? `Wishlist, ${count} saved` : "Wishlist, nothing saved"}
    >
      <Heart className="size-[1.4rem]" aria-hidden="true" />
      {count ? (
        <span className="tabular absolute top-1 right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-navy-deep px-1 text-[0.7rem] font-bold text-white">
          {count > 99 ? "99+" : count}
        </span>
      ) : null}
    </Link>
  );
}
