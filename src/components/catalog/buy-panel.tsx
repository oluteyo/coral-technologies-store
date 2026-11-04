"use client";

import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { formatKes } from "@/lib/catalog/format";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";

/**
 * Quantity selector and "Order on WhatsApp". The message carries the
 * product, quantity, listed price and a link back to the page. The shop
 * confirms the real price and stock in the chat; nothing is reserved or paid
 * by opening WhatsApp. The cart and checkout arrive in Stage 4.
 */
export function BuyPanel({
  whatsappNumber,
  name,
  priceKes,
  stock,
  productUrl,
}: {
  whatsappNumber: string;
  name: string;
  priceKes: number;
  stock: number;
  productUrl: string;
}) {
  const max = Math.max(1, Math.min(stock, 10));
  const [qty, setQty] = useState(1);
  const soldOut = stock <= 0;

  const message = soldOut
    ? [
        "Hello Coral Technologies, I'm interested in this item, which shows as out of stock:",
        name,
        productUrl,
        "Will it be available again, or do you have something similar?",
      ].join("\n")
    : [
        "Hello Coral Technologies, I'd like to order:",
        `${name}`,
        `Quantity: ${qty}`,
        `Listed price: ${formatKes(priceKes)} each (${formatKes(priceKes * qty)} total)`,
        productUrl,
        "Please confirm availability.",
      ].join("\n");

  return (
    <div className="rounded-2xl border border-line bg-mist p-4 sm:p-5">
      {!soldOut ? (
        <div className="flex items-center justify-between gap-4">
          <span id="qty-label" className="text-sm font-medium text-ink">
            Quantity
          </span>
          <div role="group" aria-labelledby="qty-label" className="flex items-center rounded-lg border border-line bg-surface">
            <button
              type="button"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              disabled={qty <= 1}
              aria-label="Decrease quantity"
              className="flex size-11 items-center justify-center text-brand-navy disabled:opacity-40"
            >
              <Minus className="size-4" aria-hidden="true" />
            </button>
            <output aria-live="polite" className="tabular w-10 text-center font-semibold">
              {qty}
            </output>
            <button
              type="button"
              onClick={() => setQty((q) => Math.min(max, q + 1))}
              disabled={qty >= max}
              aria-label="Increase quantity"
              className="flex size-11 items-center justify-center text-brand-navy disabled:opacity-40"
            >
              <Plus className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}

      <a
        href={buildWhatsAppUrl(whatsappNumber, message)}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-whatsapp font-semibold text-white transition-colors hover:bg-whatsapp-hover first:mt-0"
      >
        <WhatsAppIcon />
        {soldOut ? "Ask when it's back" : "Order on WhatsApp"}
      </a>
      <p className="mt-2 text-center text-xs text-ink-muted">
        We confirm price and availability with you before anything is final.
      </p>
    </div>
  );
}
