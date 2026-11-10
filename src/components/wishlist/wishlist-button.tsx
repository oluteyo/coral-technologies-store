"use client";

import { Heart } from "lucide-react";
import { useWishlist, wishlist } from "@/lib/wishlist/store";

/**
 * Save / unsave a product. Works for guests (kept in this browser) and for
 * signed-in customers (also kept on their account).
 */
export function WishlistButton({
  productId,
  productName,
  variant = "icon",
  className = "",
}: {
  productId: string;
  productName: string;
  variant?: "icon" | "full";
  className?: string;
}) {
  const saved = useWishlist().includes(productId);
  const label = saved ? `Remove ${productName} from your wishlist` : `Save ${productName} to your wishlist`;

  if (variant === "full") {
    return (
      <button
        type="button"
        aria-pressed={saved}
        onClick={() => wishlist.toggle(productId)}
        className={`inline-flex h-12 items-center justify-center gap-2 rounded-full border px-5 text-sm font-semibold transition-colors ${
          saved ? "border-brand-red/40 bg-brand-red-soft text-brand-red" : "border-line text-brand-navy hover:border-brand-navy"
        } ${className}`}
      >
        <Heart className={`size-4 ${saved ? "fill-current" : ""}`} aria-hidden="true" />
        {saved ? "Saved to wishlist" : "Save to wishlist"}
      </button>
    );
  }

  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={label}
      title={saved ? "Saved" : "Save"}
      onClick={(e) => {
        e.preventDefault();
        wishlist.toggle(productId);
      }}
      className={`flex size-9 items-center justify-center rounded-full bg-white/95 shadow-[var(--shadow-card)] ring-1 ring-line backdrop-blur transition-colors hover:ring-brand-navy ${
        saved ? "text-brand-red" : "text-brand-navy"
      } ${className}`}
    >
      <Heart className={`size-[1.1rem] ${saved ? "fill-current" : ""}`} aria-hidden="true" />
    </button>
  );
}
