import "server-only";

import { and, asc, count, desc, eq, inArray, sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { customerAddresses, customerUsers, orders, products, wishlistItems } from "@/lib/db/schema";
import type { CheckoutDetails } from "@/lib/orders/checkout-schema";

/**
 * Customer account data. Every function takes the signed-in customer's ID
 * (from getCustomer()) and only ever touches that customer's rows.
 */

export const MAX_ADDRESSES = 10;

/** Links a just-placed order to the customer who placed it (by its reference, once, never re-linked). */
export async function linkOrderToAccount(reference: string, userId: string) {
  try {
    await getDb()
      .update(orders)
      .set({ accountId: userId })
      .where(and(eq(orders.reference, reference), sql`${orders.accountId} is null`, sql`${orders.createdAt} > now() - interval '10 minutes'`));
  } catch (error) {
    console.error("[account] could not link order", error instanceof Error ? error.name : "");
  }
}

export async function listOrders(userId: string) {
  return getDb().query.orders.findMany({
    where: (o, { eq }) => eq(o.accountId, userId),
    orderBy: (o, { desc }) => [desc(o.createdAt)],
    columns: { reference: true, status: true, paymentStatus: true, totalKes: true, createdAt: true, fulfilmentMethod: true },
    with: { items: { columns: { productName: true, quantity: true }, orderBy: (i, { asc }) => [asc(i.position)] } },
    limit: 100,
  });
}

export async function getAccountOrder(userId: string, reference: string) {
  if (!/^CT-[2-9A-HJ-NP-Z]{6}$/.test(reference)) return null;
  return (
    (await getDb().query.orders.findFirst({
      where: (o, { and, eq }) => and(eq(o.accountId, userId), eq(o.reference, reference)),
      columns: {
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
    })) ?? null
  );
}

// --- Profile ---------------------------------------------------------------

export async function updateProfile(userId: string, v: { name: string; phone: string | null }) {
  await getDb().update(customerUsers).set({ name: v.name, phone: v.phone, updatedAt: new Date() }).where(eq(customerUsers.id, userId));
}

// --- Addresses ---------------------------------------------------------------

export type AddressInput = { label: string; county: string; town: string; area: string; building: string; directions: string; isDefault: boolean };

export async function listAddresses(userId: string) {
  return getDb()
    .select({
      id: customerAddresses.id,
      label: customerAddresses.label,
      county: customerAddresses.county,
      town: customerAddresses.town,
      area: customerAddresses.area,
      building: customerAddresses.building,
      directions: customerAddresses.directions,
      isDefault: customerAddresses.isDefault,
    })
    .from(customerAddresses)
    .where(eq(customerAddresses.userId, userId))
    .orderBy(desc(customerAddresses.isDefault), asc(customerAddresses.createdAt));
}

/** Returns false when the customer already has the maximum number of addresses. */
export async function addAddress(userId: string, a: AddressInput): Promise<boolean> {
  const db = getDb();
  const [{ n }] = await db.select({ n: count() }).from(customerAddresses).where(eq(customerAddresses.userId, userId));
  if (n >= MAX_ADDRESSES) return false;
  const first = n === 0;
  if (a.isDefault && !first) await db.update(customerAddresses).set({ isDefault: false }).where(eq(customerAddresses.userId, userId));
  await db.insert(customerAddresses).values({
    userId,
    label: a.label,
    county: a.county,
    town: a.town,
    area: a.area,
    building: a.building || null,
    directions: a.directions || null,
    isDefault: a.isDefault || first,
  });
  return true;
}

export async function deleteAddress(userId: string, id: string) {
  await getDb().delete(customerAddresses).where(and(eq(customerAddresses.id, id), eq(customerAddresses.userId, userId)));
}

export async function setDefaultAddress(userId: string, id: string) {
  const db = getDb();
  const own = await db.select({ id: customerAddresses.id }).from(customerAddresses).where(and(eq(customerAddresses.id, id), eq(customerAddresses.userId, userId)));
  if (!own.length) return;
  await db.update(customerAddresses).set({ isDefault: sql`${customerAddresses.id} = ${id}` }).where(eq(customerAddresses.userId, userId));
}

/** From checkout's "Save this address": skipped if the same address is already saved. */
export async function saveAddressFromCheckout(userId: string, d: CheckoutDetails) {
  try {
    const existing = await listAddresses(userId);
    const same = existing.some(
      (a) => a.county === d.county && a.town.toLowerCase() === d.town.toLowerCase() && a.area.toLowerCase() === d.area.toLowerCase() && (a.building ?? "") === d.building,
    );
    if (same || !d.county) return;
    await addAddress(userId, { label: d.area.slice(0, 40) || "Delivery", county: d.county, town: d.town, area: d.area, building: d.building, directions: d.directions, isDefault: existing.length === 0 });
  } catch (error) {
    console.error("[account] could not save address", error instanceof Error ? error.name : "");
  }
}

// --- Wishlist ----------------------------------------------------------------

export const MAX_WISHLIST = 48;

export async function getWishlistIds(userId: string): Promise<string[]> {
  const rows = await getDb()
    .select({ id: wishlistItems.productId })
    .from(wishlistItems)
    .where(eq(wishlistItems.userId, userId))
    .orderBy(desc(wishlistItems.createdAt))
    .limit(MAX_WISHLIST);
  return rows.map((r) => r.id);
}

/** Adds products that exist (unknown IDs are ignored). */
export async function addToWishlist(userId: string, ids: string[]) {
  if (!ids.length) return;
  const db = getDb();
  const real = await db.select({ id: products.id }).from(products).where(inArray(products.id, ids));
  if (!real.length) return;
  await db
    .insert(wishlistItems)
    .values(real.map((r) => ({ userId, productId: r.id })))
    .onConflictDoNothing();
  // Keep the newest MAX_WISHLIST only.
  await db.execute(sql`
    delete from ${wishlistItems} where ${wishlistItems.userId} = ${userId} and ${wishlistItems.productId} not in (
      select ${wishlistItems.productId} from ${wishlistItems} where ${wishlistItems.userId} = ${userId}
      order by ${wishlistItems.createdAt} desc limit ${MAX_WISHLIST})`);
}

export async function removeFromWishlist(userId: string, id: string) {
  await getDb().delete(wishlistItems).where(and(eq(wishlistItems.userId, userId), eq(wishlistItems.productId, id)));
}
