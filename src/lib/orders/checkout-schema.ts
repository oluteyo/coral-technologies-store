import { z } from "zod";
import { normalizeKenyanPhone } from "./phone";

/**
 * Checkout rules, shared by the browser form (instant feedback) and the
 * server (the check that actually counts). The database checks again.
 */
export const MAX_CART_LINES = 20;
export const MAX_LINE_QUANTITY = 10;

/** Kenya's 47 counties, for the delivery address. */
export const KENYAN_COUNTIES = [
  "Baringo", "Bomet", "Bungoma", "Busia", "Elgeyo-Marakwet", "Embu", "Garissa", "Homa Bay", "Isiolo", "Kajiado",
  "Kakamega", "Kericho", "Kiambu", "Kilifi", "Kirinyaga", "Kisii", "Kisumu", "Kitui", "Kwale", "Laikipia", "Lamu",
  "Machakos", "Makueni", "Mandera", "Marsabit", "Meru", "Migori", "Mombasa", "Murang'a", "Nairobi", "Nakuru", "Nandi",
  "Narok", "Nyamira", "Nyandarua", "Nyeri", "Samburu", "Siaya", "Taita-Taveta", "Tana River", "Tharaka-Nithi",
  "Trans Nzoia", "Turkana", "Uasin Gishu", "Vihiga", "Wajir", "West Pokot",
] as const;

const text = (max: number) => z.string().trim().max(max, `Use ${max} characters or fewer`);

export const checkoutDetailsSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, "Enter your full name")
      .max(100, "Use 100 characters or fewer"),
    phone: z
      .string()
      .trim()
      .refine((v) => normalizeKenyanPhone(v) !== null, "Enter a Kenyan mobile number, e.g. 0712 345 678"),
    email: z.union([
      z.literal(""),
      z.email("Enter a valid email address, or leave this empty").max(254),
    ]),
    fulfilment: z.enum(["delivery", "collection"], {
      error: "Choose store pickup or delivery",
    }),
    county: z.union([z.literal(""), z.enum(KENYAN_COUNTIES, { error: "Choose a county from the list" })]),
    town: text(50),
    area: text(60),
    building: text(50),
    directions: text(150),
    instructions: text(300),
    /** Hidden from people; bots that fill every field fill this one. */
    website: z.string().max(0),
  })
  .superRefine((v, ctx) => {
    if (v.fulfilment !== "delivery") return;
    const need = (field: "county" | "town" | "area", message: string, min = 2) => {
      if (v[field].length < min) ctx.addIssue({ code: "custom", path: [field], message });
    };
    need("county", "Choose your county", 1);
    need("town", "Enter your town, e.g. Nairobi or Thika");
    need("area", "Enter your estate or area, e.g. Westlands");
  });

/** The delivery address as one line, as saved on the order: "Area, Town, County · Building". */
export function deliveryAddressLine(d: Pick<CheckoutDetails, "county" | "town" | "area" | "building">): string {
  const place = [d.area, d.town, d.county ? `${d.county} County` : ""].filter(Boolean).join(", ");
  return [place, d.building].filter(Boolean).join(" · ");
}

/** Directions and notes as saved on the order (directions first, labelled). */
export function orderNotes(d: Pick<CheckoutDetails, "fulfilment" | "directions" | "instructions">): string {
  const parts = [d.fulfilment === "delivery" && d.directions ? `Directions: ${d.directions}` : "", d.instructions].filter(Boolean);
  return parts.join("\n");
}

export type CheckoutDetails = z.infer<typeof checkoutDetailsSchema>;

export const cartLinesSchema = z
  .array(
    z.object({
      productId: z.uuid(),
      quantity: z.number().int().min(1).max(MAX_LINE_QUANTITY),
    }),
  )
  .min(1, "Your cart is empty")
  .max(MAX_CART_LINES);

export type CartLineInput = z.infer<typeof cartLinesSchema>[number];
