import "server-only";

import { sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import type { CartLineInput, CheckoutDetails } from "@/lib/orders/checkout-schema";
import { normalizeKenyanPhone } from "@/lib/orders/phone";
import {
  ACCESS_TOKEN_PATTERN,
  generateAccessToken,
  generateOrderReference,
  hashAccessToken,
} from "@/lib/orders/tokens";

export type CreateOrderResult =
  | { ok: true; accessToken: string; reference: string }
  | { ok: false; code: "rate_limited" | "invalid" | "price_changed" | "store_not_configured" | "unknown" }
  | { ok: false; code: "unavailable"; productId: string }
  | { ok: false; code: "insufficient_stock"; productId: string; available: number };

const allowSamples = () => process.env.VERCEL_ENV !== "production";

/** Finds our "coral:..." code in an error or any error it wraps. */
function coralCode(error: unknown): string | null {
  for (let e: unknown = error, depth = 0; e && depth < 5; depth++) {
    const msg = e instanceof Error ? e.message : String(e);
    const m = msg.match(/coral:[a-z_]+(?::[^\s"]+)*/);
    if (m) return m[0];
    e = e instanceof Error ? e.cause : undefined;
  }
  return null;
}

function isReferenceCollision(error: unknown): boolean {
  for (let e: unknown = error, depth = 0; e && depth < 5; depth++) {
    const msg = e instanceof Error ? e.message : String(e);
    if (msg.includes("orders_reference_unique")) return true;
    e = e instanceof Error ? e.cause : undefined;
  }
  return false;
}

/**
 * Saves an order. Prices, stock and the delivery fee are decided by the
 * database function `create_order`; nothing price-related comes from the
 * browser. `expectedTotalKes` is only a check that the customer saw the
 * current total.
 */
export async function createOrder(input: {
  details: CheckoutDetails;
  lines: CartLineInput[];
  expectedTotalKes: number;
  clientIpHash: string | null;
}): Promise<CreateOrderResult> {
  const { details } = input;
  const phone = normalizeKenyanPhone(details.phone);
  if (!phone) return { ok: false, code: "invalid" };

  const items = input.lines.map((l) => ({ product_id: l.productId, quantity: l.quantity }));
  const accessToken = generateAccessToken();
  const tokenHash = hashAccessToken(accessToken);

  // A new reference collides about once in a billion orders; retry if so.
  for (let attempt = 0; attempt < 3; attempt++) {
    const reference = generateOrderReference();
    try {
      await getDb().execute(sql`
        select * from create_order(
          ${reference}, ${tokenHash}, ${details.fullName}, ${phone},
          ${details.email || null}, ${details.fulfilment}::fulfilment_method,
          ${details.fulfilment === "delivery" ? details.deliveryLocation : null},
          ${details.instructions || null}, ${JSON.stringify(items)}::jsonb,
          ${input.expectedTotalKes}::integer, ${allowSamples()}, ${input.clientIpHash}
        )`);
      return { ok: true, accessToken, reference };
    } catch (error) {
      if (isReferenceCollision(error)) continue;

      const code = coralCode(error);
      const [, kind, a, b] = code?.split(":") ?? [];
      switch (kind) {
        case "rate_limited":
        case "price_changed":
        case "store_not_configured":
          return { ok: false, code: kind };
        case "invalid_details":
        case "invalid_cart":
          return { ok: false, code: "invalid" };
        case "unavailable":
          return { ok: false, code: "unavailable", productId: a };
        case "insufficient_stock":
          return { ok: false, code: "insufficient_stock", productId: a, available: Number(b) };
      }
      // Unexpected: log the error type only, never the customer's details.
      console.error("[orders] create failed", error instanceof Error ? error.name : typeof error);
      return { ok: false, code: "unknown" };
    }
  }
  return { ok: false, code: "unknown" };
}

/**
 * Loads an order for its private confirmation link. Never cached: every
 * visit reads the current status.
 */
export async function getOrderByAccessToken(token: string) {
  if (!ACCESS_TOKEN_PATTERN.test(token)) return null;
  const order = await getDb().query.orders.findFirst({
    where: (o, { eq }) => eq(o.accessTokenHash, hashAccessToken(token)),
    columns: {
      id: true,
      reference: true,
      customerName: true,
      customerPhone: true,
      customerEmail: true,
      fulfilmentMethod: true,
      deliveryLocation: true,
      instructions: true,
      subtotalKes: true,
      deliveryFeeKes: true,
      totalKes: true,
      status: true,
      paymentStatus: true,
      createdAt: true,
    },
    with: {
      items: {
        columns: { productName: true, productSlug: true, quantity: true, unitPriceKes: true, lineTotalKes: true },
        orderBy: (i, { asc }) => [asc(i.position)],
      },
    },
  });
  return order ?? null;
}

export type CustomerOrder = NonNullable<Awaited<ReturnType<typeof getOrderByAccessToken>>>;
