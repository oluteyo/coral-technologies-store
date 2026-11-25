"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { cartLinesSchema, checkoutDetailsSchema } from "@/lib/orders/checkout-schema";
import { hashClientIp } from "@/lib/orders/tokens";
import { buildOrderMessage } from "@/lib/orders/whatsapp-message";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { getCustomer } from "@/server/customer-auth";
import { linkOrderToAccount, saveAddressFromCheckout } from "@/server/customer-data";
import { createOrder, getOrderByAccessToken } from "@/server/orders";
import { getStoreSettings } from "@/server/store-settings";

export type PlaceOrderResult =
  | { ok: true; accessToken: string; reference: string; whatsappUrl: string }
  | {
      ok: false;
      message: string;
      /** Field-level messages for the form. */
      fieldErrors?: Partial<Record<string, string>>;
      /** Cart problems the customer must fix before trying again. */
      stock?: { productId: string; available: number }[];
      /** The cart page should reload live prices. */
      refresh?: boolean;
    };

const inputSchema = z.object({
  details: checkoutDetailsSchema,
  lines: cartLinesSchema,
  expectedTotalKes: z.number().int().positive().max(100_000_000),
  /** Signed-in customers: also save the delivery address to their account. */
  saveAddress: z.boolean().optional(),
});

/**
 * Places an order from the checkout form.
 *
 * Everything is checked again here: the browser's checks are only for the
 * customer's convenience and can be bypassed.
 */
export async function placeOrder(raw: unknown): Promise<PlaceOrderResult> {
  const parsed = inputSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      if (issue.path[0] === "details" && typeof issue.path[1] === "string") {
        fieldErrors[issue.path[1]] ??= issue.message;
      }
    }
    // A filled-in hidden field means a bot; give it nothing useful.
    if (fieldErrors.website) return { ok: false, message: "We couldn't place this order." };
    return { ok: false, message: "Please check the highlighted details.", fieldErrors };
  }

  const { details, lines, expectedTotalKes } = parsed.data;

  // Combine repeated products into one line.
  const merged = new Map<string, number>();
  for (const l of lines) merged.set(l.productId, Math.min(10, (merged.get(l.productId) ?? 0) + l.quantity));

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || null;

  const result = await createOrder({
    details,
    lines: [...merged].map(([productId, quantity]) => ({ productId, quantity })),
    expectedTotalKes,
    clientIpHash: hashClientIp(ip),
  });

  if (result.ok) {
    // Orders placed while signed in appear in the customer's order history.
    const customer = await getCustomer();
    if (customer) {
      await linkOrderToAccount(result.reference, customer.id);
      if (parsed.data.saveAddress && details.fulfilment === "delivery") await saveAddressFromCheckout(customer.id, details);
    }
    // The WhatsApp message is built from the saved order, so every figure is the database's.
    const [order, settings] = await Promise.all([getOrderByAccessToken(result.accessToken), getStoreSettings()]);
    const whatsappUrl = order
      ? buildWhatsAppUrl(settings.whatsappNumber, buildOrderMessage(order, settings.addressLine))
      : buildWhatsAppUrl(settings.whatsappNumber, `Hello Coral Technologies, I've placed order ${result.reference}.`);
    return { ok: true, accessToken: result.accessToken, reference: result.reference, whatsappUrl };
  }

  switch (result.code) {
    case "rate_limited":
      return {
        ok: false,
        message:
          "We've received several orders from you in the last few minutes. Please wait 15 minutes, or message us on WhatsApp.",
      };
    case "price_changed":
      return {
        ok: false,
        message: "A price in your cart has just changed. Check the updated total, then place your order again.",
        refresh: true,
      };
    case "insufficient_stock":
      return {
        ok: false,
        message:
          result.available > 0
            ? `Only ${result.available} of one item ${result.available === 1 ? "is" : "are"} in stock now. We've updated your cart.`
            : "One item has just sold out. Remove it from your cart to continue.",
        stock: [{ productId: result.productId, available: result.available }],
        refresh: true,
      };
    case "unavailable":
      return {
        ok: false,
        message: "One item is no longer available. Remove it from your cart to continue.",
        stock: [{ productId: result.productId, available: 0 }],
        refresh: true,
      };
    case "invalid":
      return { ok: false, message: "Please check your details and cart, then try again." };
    default:
      return {
        ok: false,
        message: "We couldn't place your order just now. Please try again, or message us on WhatsApp.",
      };
  }
}
