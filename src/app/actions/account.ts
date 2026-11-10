"use server";

import { z } from "zod";
import { KENYAN_COUNTIES } from "@/lib/orders/checkout-schema";
import { normalizeKenyanPhone } from "@/lib/orders/phone";
import { getCustomer } from "@/server/customer-auth";
import {
  addAddress,
  addToWishlist,
  deleteAddress,
  getWishlistIds,
  MAX_ADDRESSES,
  MAX_WISHLIST,
  removeFromWishlist,
  setDefaultAddress,
  updateProfile,
} from "@/server/customer-data";

/**
 * Customer account actions. Each one checks the customer session itself;
 * the browser never says whose data to change.
 */
export type ActionResult = { ok: true } | { ok: false; message: string; fieldErrors?: Record<string, string> };

const signedOut: ActionResult = { ok: false, message: "Please sign in again." };

const fieldErrors = (e: z.ZodError) => {
  const out: Record<string, string> = {};
  for (const i of e.issues) if (typeof i.path[0] === "string") out[i.path[0]] ??= i.message;
  return out;
};

const profileSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(100, "Use 100 characters or fewer"),
  phone: z
    .string()
    .trim()
    .refine((v) => v === "" || normalizeKenyanPhone(v) !== null, "Enter a Kenyan mobile number, e.g. 0712 345 678"),
});

export async function saveProfile(raw: unknown): Promise<ActionResult> {
  const c = await getCustomer();
  if (!c) return signedOut;
  const parsed = profileSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, message: "Please check the highlighted details.", fieldErrors: fieldErrors(parsed.error) };
  await updateProfile(c.id, { name: parsed.data.name, phone: parsed.data.phone ? normalizeKenyanPhone(parsed.data.phone) : null });
  return { ok: true };
}

const addressSchema = z.object({
  label: z.string().trim().min(1, "Give it a name, e.g. Home").max(40, "Use 40 characters or fewer"),
  county: z.enum(KENYAN_COUNTIES, { error: "Choose your county" }),
  town: z.string().trim().min(2, "Enter your town").max(50),
  area: z.string().trim().min(2, "Enter your estate or area").max(60),
  building: z.string().trim().max(50),
  directions: z.string().trim().max(150),
  isDefault: z.boolean(),
});

export async function createAddress(raw: unknown): Promise<ActionResult> {
  const c = await getCustomer();
  if (!c) return signedOut;
  const parsed = addressSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, message: "Please check the highlighted details.", fieldErrors: fieldErrors(parsed.error) };
  const added = await addAddress(c.id, parsed.data);
  return added ? { ok: true } : { ok: false, message: `You can save up to ${MAX_ADDRESSES} addresses. Remove one first.` };
}

const id = z.uuid();

export async function removeAddress(raw: unknown): Promise<ActionResult> {
  const c = await getCustomer();
  if (!c) return signedOut;
  const parsed = id.safeParse(raw);
  if (!parsed.success) return { ok: false, message: "Address not found." };
  await deleteAddress(c.id, parsed.data);
  return { ok: true };
}

export async function makeDefaultAddress(raw: unknown): Promise<ActionResult> {
  const c = await getCustomer();
  if (!c) return signedOut;
  const parsed = id.safeParse(raw);
  if (!parsed.success) return { ok: false, message: "Address not found." };
  await setDefaultAddress(c.id, parsed.data);
  return { ok: true };
}

/**
 * Merges this browser's saved products into the signed-in customer's
 * wishlist and returns the combined list. Guests get { signedIn: false }.
 */
export async function syncWishlist(raw: unknown): Promise<{ signedIn: boolean; ids: string[] }> {
  const c = await getCustomer();
  if (!c) return { signedIn: false, ids: [] };
  const local = z.array(z.uuid()).max(MAX_WISHLIST).safeParse(raw);
  if (local.success && local.data.length) await addToWishlist(c.id, local.data);
  return { signedIn: true, ids: await getWishlistIds(c.id) };
}

export async function changeWishlist(raw: unknown): Promise<void> {
  const c = await getCustomer();
  if (!c) return;
  const parsed = z.object({ add: z.uuid().optional(), remove: z.uuid().optional() }).safeParse(raw);
  if (!parsed.success) return;
  if (parsed.data.add) await addToWishlist(c.id, [parsed.data.add]);
  if (parsed.data.remove) await removeFromWishlist(c.id, parsed.data.remove);
}
