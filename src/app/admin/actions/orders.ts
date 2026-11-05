"use server";

import { eq, sql } from "drizzle-orm";
import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { orderEvents, orders } from "@/lib/db/schema";
import { formatKes } from "@/lib/catalog/format";
import { normalizeKenyanPhone } from "@/lib/orders/phone";
import { ActionError, adminAction, optionalText } from "@/server/admin/action";
import { CATALOG_TAG } from "@/server/catalog";
import { coralCode, rest, violates } from "@/server/db-errors";

const orderId = z.uuid();
const statusSchema = z.enum(["confirmed", "processing", "shipped", "completed", "cancelled"]);

const statusWords: Record<string, string> = {
  confirmed: "confirmed",
  processing: "marked as being prepared",
  shipped: "marked as on its way / ready",
  completed: "marked as completed",
  cancelled: "cancelled",
};

/** Move an order to its next status. Confirming takes stock; cancelling returns it. */
export async function changeOrderStatus(input: unknown) {
  return adminAction(
    "orders:update",
    z.object({ orderId, to: statusSchema, note: optionalText(500) }),
    input,
    async ({ orderId, to, note }, user) => {
      try {
        await getDb().execute(
          sql`select transition_order(${orderId}::uuid, ${to}::order_status, ${user.id}, ${user.name}, ${note})`,
        );
      } catch (error) {
        const code = coralCode(error);
        if (code?.kind === "insufficient_stock") {
          const available = code.args[0];
          const name = rest(code.args, 1);
          throw new ActionError(
            `Can't confirm: only ${available} of "${name}" in stock. Adjust stock in Inventory, or contact the customer.`,
          );
        }
        if (code?.kind === "product_removed") {
          throw new ActionError(`Can't confirm: "${rest(code.args, 0)}" has been deleted from the catalogue.`);
        }
        if (code?.kind === "invalid_transition") {
          throw new ActionError(`This order is already ${code.args[0]}; it can't be ${statusWords[to] ?? to} from there.`);
        }
        if (code?.kind === "order_not_found") throw new ActionError("Order not found.");
        throw error;
      }
      // Stock changed on confirm/cancel, so the shop must show new availability.
      if (to === "confirmed" || to === "cancelled") updateTag(CATALOG_TAG);
      refresh();
      return { ok: true, message: `Order ${statusWords[to]}.` };
    },
  );
}

/** Record money received outside the website (cash, M-Pesa to the shop, bank). */
export async function recordPayment(input: unknown) {
  return adminAction(
    "payments:record",
    z
      .object({
        orderId,
        method: z.enum(["mpesa", "cash", "bank_transfer", "card", "other"]),
        amountKes: z.coerce.number().int("Whole shillings only").positive("Enter the amount received").max(100_000_000),
        reference: optionalText(40),
        payerPhone: optionalText(20),
      })
      .superRefine((v, ctx) => {
        if (v.method === "mpesa" && (!v.reference || !/^[A-Z0-9]{8,12}$/i.test(v.reference))) {
          ctx.addIssue({ code: "custom", path: ["reference"], message: "Enter the M-Pesa transaction code, e.g. SGH12AB3CD" });
        }
        if (v.payerPhone && !normalizeKenyanPhone(v.payerPhone)) {
          ctx.addIssue({ code: "custom", path: ["payerPhone"], message: "Enter a Kenyan mobile number, or leave empty" });
        }
      }),
    input,
    async (d, user) => {
      try {
        await getDb().execute(sql`
          select record_payment(${d.orderId}::uuid, ${d.method}::payment_method, ${d.amountKes}::integer,
            ${d.reference}, ${d.payerPhone ? normalizeKenyanPhone(d.payerPhone) : null}, ${user.id}, ${user.name})`);
      } catch (error) {
        if (violates(error, "payments_provider_reference_uq")) {
          throw new ActionError("That transaction code has already been recorded.");
        }
        const code = coralCode(error);
        if (code?.kind === "order_cancelled") throw new ActionError("This order is cancelled; payments can't be recorded.");
        if (code?.kind === "order_refunded") throw new ActionError("This order was refunded; payments can't be recorded.");
        throw error;
      }
      refresh();
      return { ok: true, message: `${formatKes(d.amountKes)} recorded.` };
    },
  );
}

export async function markRefunded(input: unknown) {
  return adminAction(
    "payments:record",
    z.object({ orderId, note: optionalText(500) }),
    input,
    async ({ orderId, note }, user) => {
      try {
        await getDb().execute(sql`select mark_order_refunded(${orderId}::uuid, ${note}, ${user.id}, ${user.name})`);
      } catch (error) {
        if (coralCode(error)?.kind === "nothing_to_refund") throw new ActionError("There's no payment on this order to refund.");
        throw error;
      }
      refresh();
      return { ok: true, message: "Marked as refunded." };
    },
  );
}

/** Private staff notes; never shown to the customer. */
export async function saveStaffNotes(input: unknown) {
  return adminAction(
    "orders:update",
    z.object({ orderId, notes: optionalText(2000) }),
    input,
    async ({ orderId, notes }, user) => {
      const db = getDb();
      const updated = await db
        .update(orders)
        .set({ staffNotes: notes })
        .where(eq(orders.id, orderId))
        .returning({ id: orders.id });
      if (!updated.length) throw new ActionError("Order not found.");
      await db.insert(orderEvents).values({ orderId, kind: "note", note: "Staff notes updated", actorId: user.id, actorName: user.name });
      refresh();
      return { ok: true, message: "Notes saved." };
    },
  );
}
