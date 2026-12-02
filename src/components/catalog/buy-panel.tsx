"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Check, Minus, Plus, ShoppingBag } from "lucide-react";
import { cart, useCart } from "@/lib/cart/store";
import { formatKes } from "@/lib/catalog/format";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";

/**
 * Quantity, "Add to cart" and a direct WhatsApp option. The quantity can
 * never exceed the stock shown, counting what is already in the cart.
 * The server checks stock again when the order is placed.
 *
 * On phones and tablets, a slim bar with the price, "Add to cart" and
 * WhatsApp stays at the bottom of the screen whenever this panel is
 * scrolled out of view, so the actions are always one tap away.
 */
export function BuyPanel({
  productId,
  slug,
  whatsappNumber,
  name,
  priceKes,
  stock,
  productUrl,
}: {
  productId: string;
  slug: string;
  whatsappNumber: string;
  name: string;
  priceKes: number;
  stock: number;
  productUrl: string;
}) {
  const lines = useCart();
  const inCart = lines.find((l) => l.productId === productId)?.quantity ?? 0;
  const maxPerOrder = Math.min(stock, 10);
  const canAdd = Math.max(0, maxPerOrder - inCart);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const soldOut = stock <= 0;
  const effectiveQty = Math.max(1, Math.min(qty, canAdd || 1));
  const panel = useRef<HTMLDivElement>(null);
  const [panelVisible, setPanelVisible] = useState(true);

  useEffect(() => {
    const el = panel.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => setPanelVisible(entry.isIntersecting), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const message = soldOut
    ? [
        "Hello Coral Technologies, I'm interested in this item, which shows as out of stock:",
        name,
        productUrl,
        "Will it be available again, or do you have something similar?",
      ].join("\n")
    : [
        "Hello Coral Technologies, I'm interested in:",
        name,
        `Quantity: ${effectiveQty}`,
        `Listed price: ${formatKes(priceKes)} each`,
        productUrl,
        "Is it available?",
      ].join("\n");

  const whatsappUrl = buildWhatsAppUrl(whatsappNumber, message);
  const addToCart = () => {
    cart.add({ productId, slug }, effectiveQty, maxPerOrder);
    setAdded(true);
    setQty(1);
  };

  return (
    <>
    <div ref={panel} className="rounded-2xl border border-line/80 bg-paper/80 p-4 shadow-card backdrop-blur sm:p-5">
      {!soldOut && canAdd > 0 ? (
        <div className="flex items-center justify-between gap-4">
          <span id="qty-label" className="text-sm font-medium text-ink">
            Quantity
          </span>
          <div role="group" aria-labelledby="qty-label" className="flex items-center rounded-full border border-line bg-surface">
            <button
              type="button"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              disabled={effectiveQty <= 1}
              aria-label="Decrease quantity"
              className="flex size-11 items-center justify-center text-ink disabled:opacity-40"
            >
              <Minus className="size-4" aria-hidden="true" />
            </button>
            <output aria-live="polite" className="tabular w-10 text-center font-semibold">
              {effectiveQty}
            </output>
            <button
              type="button"
              onClick={() => setQty((q) => Math.min(canAdd, q + 1))}
              disabled={effectiveQty >= canAdd}
              aria-label="Increase quantity"
              className="flex size-11 items-center justify-center text-ink disabled:opacity-40"
            >
              <Plus className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}

      {!soldOut ? (
        canAdd > 0 ? (
          <button
            type="button"
            onClick={addToCart}
            className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-brand-red-solid font-semibold text-white transition-colors hover:bg-brand-red"
          >
            <ShoppingBag className="size-5" aria-hidden="true" />
            Add to cart
          </button>
        ) : (
          <p className="rounded-lg bg-surface px-3 py-2.5 text-sm text-ink-muted">
            Your cart already has all {maxPerOrder} available.
          </p>
        )
      ) : null}

      {added || inCart > 0 ? (
        <p role="status" className="mt-3 flex items-center justify-between gap-2 text-sm">
          <span className="flex items-center gap-1.5 font-medium text-whatsapp">
            <Check className="size-4" aria-hidden="true" />
            {inCart} in your cart
          </span>
          <Link href="/cart" className="font-semibold text-brand-blue hover:underline">
            View cart
          </Link>
        </p>
      ) : null}

      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={`mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-full font-semibold transition-colors ${
          soldOut
            ? "bg-whatsapp text-white hover:bg-whatsapp-hover"
            : "border border-line bg-surface text-whatsapp hover:border-whatsapp"
        }`}
      >
        <WhatsAppIcon />
        {soldOut ? "Ask when it's back" : "Order or ask on WhatsApp"}
      </a>
    </div>

    {/* Phones and tablets: sticky bar while the panel above is out of view. */}
    <div
      aria-hidden={panelVisible}
      inert={panelVisible}
      data-sticky-buy
      className={`fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 px-4 py-2.5 shadow-[0_-4px_16px_-6px_rgb(17_19_24/0.18)] backdrop-blur transition-transform duration-200 motion-reduce:transition-none lg:hidden ${
        panelVisible ? "translate-y-full" : "translate-y-0"
      }`}
      style={{ paddingBottom: "max(0.625rem, env(safe-area-inset-bottom))" }}
    >
      <div className="mx-auto flex max-w-3xl items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs text-ink-muted">{name}</p>
          <p className="tabular font-extrabold text-ink">{formatKes(priceKes)}</p>
        </div>
        {!soldOut && canAdd > 0 ? (
          <button
            type="button"
            onClick={addToCart}
            className="flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-brand-red-solid px-4 text-sm font-semibold text-white hover:bg-brand-red"
          >
            <ShoppingBag className="size-4" aria-hidden="true" />
            {added ? "Add another" : "Add to cart"}
          </button>
        ) : null}
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={soldOut ? "Ask on WhatsApp when it's back" : "Ask about it on WhatsApp"}
          className="flex size-11 shrink-0 items-center justify-center rounded-full bg-whatsapp text-white hover:bg-whatsapp-hover"
        >
          <WhatsAppIcon />
        </a>
      </div>
    </div>
    </>
  );
}
