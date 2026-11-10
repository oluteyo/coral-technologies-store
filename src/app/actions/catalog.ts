"use server";

import { z } from "zod";
import { getProductsByIds, type ProductCardData } from "@/server/catalog";

const ids = z.array(z.string().uuid()).max(48);

/**
 * Current details for products the visitor saved or viewed (their IDs come
 * from the browser). Only published products are returned; anything else
 * is silently left out.
 */
export async function loadProductCards(input: unknown): Promise<ProductCardData[]> {
  const parsed = ids.safeParse(input);
  if (!parsed.success) return [];
  return getProductsByIds(parsed.data);
}
