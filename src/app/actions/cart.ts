"use server";

import { z } from "zod";
import { MAX_CART_LINES } from "@/lib/orders/checkout-schema";
import { getProductsForCart, type CartProduct } from "@/server/catalog";
import { getStoreSettings } from "@/server/store-settings";

export type CartDetails = {
  products: CartProduct[];
  deliveryFeeKes: number;
};

const idsSchema = z.array(z.uuid()).max(MAX_CART_LINES);

/**
 * Live prices and stock for the products in the visitor's cart.
 * The browser only stores product IDs and quantities.
 */
export async function getCartDetails(productIds: string[]): Promise<CartDetails> {
  const ids = idsSchema.safeParse([...new Set(productIds)]);
  const settings = await getStoreSettings();
  if (!ids.success || ids.data.length === 0) {
    return { products: [], deliveryFeeKes: settings.deliveryFeeKes };
  }
  return { products: await getProductsForCart(ids.data), deliveryFeeKes: settings.deliveryFeeKes };
}
