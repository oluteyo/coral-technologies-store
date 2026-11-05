"use server";

import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { inventoryMovements } from "@/lib/db/schema";
import { ActionError, adminAction, optionalText } from "@/server/admin/action";
import { CATALOG_TAG } from "@/server/catalog";
import { violates } from "@/server/db-errors";

/**
 * Stock is changed only by adding a movement; the database updates the
 * product's stock and refuses anything that would go below zero.
 */
export async function adjustStock(input: unknown) {
  return adminAction(
    "inventory:adjust",
    z
      .object({
        productId: z.uuid(),
        direction: z.enum(["add", "remove"]),
        quantity: z.coerce.number().int("Whole numbers only").min(1, "Enter at least 1").max(1000),
        reason: z.enum(["restock", "customer_return", "adjustment", "damaged"]),
        note: optionalText(300),
      })
      .superRefine((v, ctx) => {
        const removing = v.direction === "remove";
        if (removing && (v.reason === "restock" || v.reason === "customer_return")) {
          ctx.addIssue({ code: "custom", path: ["reason"], message: "Restock and returns add stock" });
        }
        if (!removing && v.reason === "damaged") {
          ctx.addIssue({ code: "custom", path: ["reason"], message: "Damaged stock is removed, not added" });
        }
        if (v.reason === "adjustment" && !v.note) {
          ctx.addIssue({ code: "custom", path: ["note"], message: "Say why (e.g. stock count correction)" });
        }
      }),
    input,
    async (d, user) => {
      const change = d.direction === "add" ? d.quantity : -d.quantity;
      try {
        await getDb().insert(inventoryMovements).values({
          productId: d.productId,
          quantityChange: change,
          reason: d.reason,
          note: d.note,
          createdBy: user.id,
        });
      } catch (error) {
        if (violates(error, "products_stock_non_negative")) {
          throw new ActionError("That would take stock below zero. Check the current stock.");
        }
        if (violates(error, "inventory_movements_product_id")) throw new ActionError("Product not found.");
        throw error;
      }
      updateTag(CATALOG_TAG);
      refresh();
      return { ok: true, message: `Stock ${change > 0 ? "increased" : "reduced"} by ${d.quantity}.` };
    },
  );
}
