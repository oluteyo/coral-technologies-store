"use client";

import { useState } from "react";
import { ShoppingCart } from "lucide-react";
import { cart, useCart } from "@/lib/cart/store";
import { formatKes } from "@/lib/catalog/format";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";

/**
 * The two buttons on every product card: a blue "Add to cart" and (when a
 * WhatsApp number is supplied) a green WhatsApp link, both the same height,
 * sitting under the price. Mirrors BuyPanel's add-to-cart logic but compact
 * enough for a grid card.
 */
export function CardActions({
  productId,
  slug,
  name,
  priceKes,
  stockQuantity,
  href,
  whatsappNumber,
}: {
  productId: string;
  slug: string;
  name: string;
  priceKes: number;
  stockQuantity: number;
  href: string;
  whatsappNumber?: string;
}) {
  const lines = useCart();
  const inCart = lines.find((l) => l.productId === productId)?.quantity ?? 0;
  const maxPerOrder = Math.min(stockQuantity, 10);
  const canAdd = Math.max(0, maxPerOrder - inCart);
  const soldOut = stockQuantity <= 0;
  const [added, setAdded] = useState(false);

  const addToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    if (canAdd <= 0) return;
    cart.add({ productId, slug }, 1, maxPerOrder);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1500);
  };

  const productUrl = typeof window !== "undefined" ? `${window.location.origin}${href}` : href;
  const message = soldOut
    ? `Hello Coral Technologies, I'm interested in this item, which shows as out of stock:\n${name}\n${productUrl}\nWill it be available again?`
    : `Hello Coral Technologies, I'm interested in:\n${name}\nListed price: ${formatKes(priceKes)}\n${productUrl}\nIs it available?`;
  const whatsappUrl = whatsappNumber ? buildWhatsAppUrl(whatsappNumber, message) : null;

  return (
    // min-w-0 on both buttons (not just the row) is what actually lets a flex
    // child shrink below its text's natural width — without it, a narrow
    // rail card (two cards per screen on a phone) forced the WhatsApp
    // button to its full "WhatsApp"-label width and pushed both buttons
    // past the card's edge, which is what made them look cut off/overlapping
    // the next card. Both buttons now share the row evenly and truncate
    // instead of overflowing, and the WhatsApp label only shows once a card
    // is comfortably wide (sm) rather than at the viewport-based xs point,
    // which was too close to a two-up mobile card's actual width.
    <div className="relative z-10 mt-2.5 flex items-stretch gap-1.5 overflow-hidden">
      <button
        type="button"
        onClick={addToCart}
        disabled={soldOut || canAdd <= 0}
        aria-label={`Add ${name} to cart`}
        className="flex h-9 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-md bg-brand-blue-solid px-2 text-xs font-semibold text-white transition-colors hover:bg-brand-navy disabled:cursor-not-allowed disabled:opacity-50"
      >
        <ShoppingCart className="size-3.5 shrink-0" aria-hidden="true" />
        <span className="truncate">{added ? "Added" : soldOut ? "Sold out" : "Add to Cart"}</span>
      </button>
      {whatsappUrl ? (
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Ask about ${name} on WhatsApp`}
          className="flex h-9 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-md border border-whatsapp px-2 text-xs font-semibold text-whatsapp transition-colors hover:bg-whatsapp/10 sm:flex-initial sm:px-2.5"
        >
          <WhatsAppIcon className="size-3.5 shrink-0" />
          <span className="hidden truncate sm:inline">WhatsApp</span>
        </a>
      ) : null}
    </div>
  );
}
