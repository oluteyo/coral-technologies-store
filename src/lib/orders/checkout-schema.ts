import { z } from "zod";
import { normalizeKenyanPhone } from "./phone";

/**
 * Checkout rules, shared by the browser form (instant feedback) and the
 * server (the check that actually counts). The database checks again.
 */
export const MAX_CART_LINES = 20;
export const MAX_LINE_QUANTITY = 10;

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
      error: "Choose delivery or collection",
    }),
    deliveryLocation: z.string().trim().max(200, "Use 200 characters or fewer"),
    instructions: z.string().trim().max(500, "Use 500 characters or fewer"),
    /** Hidden from people; bots that fill every field fill this one. */
    website: z.string().max(0),
  })
  .superRefine((v, ctx) => {
    if (v.fulfilment === "delivery" && v.deliveryLocation.length < 3) {
      ctx.addIssue({
        code: "custom",
        path: ["deliveryLocation"],
        message: "Enter where we should deliver, e.g. Westlands, Nairobi",
      });
    }
  });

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
