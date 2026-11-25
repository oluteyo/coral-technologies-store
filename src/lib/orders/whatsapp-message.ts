import { formatKes } from "@/lib/catalog/format";
import { formatKenyanPhone } from "./phone";

export type OrderForMessage = {
  reference: string;
  customerName: string;
  customerPhone: string;
  fulfilmentMethod: "delivery" | "collection";
  deliveryLocation: string | null;
  instructions: string | null;
  subtotalKes: number;
  deliveryFeeKes: number;
  totalKes: number;
  items: { productName: string; quantity: number; unitPriceKes: number; lineTotalKes: number }[];
};

/**
 * The message the customer sends to the shop. It is built on the server
 * from the saved order, so every figure is the one in the database.
 */
export function buildOrderMessage(o: OrderForMessage, shopAddress: string): string {
  const delivery = o.fulfilmentMethod === "delivery";
  const lines = [
    "Hello Coral Technologies, I'd like to confirm my order.",
    "",
    `Order reference: ${o.reference}`,
    `Name: ${o.customerName}`,
    `Phone: ${formatKenyanPhone(o.customerPhone)}`,
    `Delivery method: ${delivery ? "Delivery" : "Store pickup"}`,
    delivery ? `Delivery address: ${o.deliveryLocation}` : `Pickup from: ${shopAddress}`,
    "",
    "Items:",
    ...o.items.map(
      (i, n) =>
        `${n + 1}. ${i.productName} × ${i.quantity} @ ${formatKes(i.unitPriceKes)} = ${formatKes(i.lineTotalKes)}`,
    ),
    "",
    `Subtotal: ${formatKes(o.subtotalKes)}`,
    `Delivery fee: ${delivery ? formatKes(o.deliveryFeeKes) : "Free (store pickup)"}`,
    `Total: ${formatKes(o.totalKes)}`,
  ];
  if (o.instructions) lines.push("", "Additional instructions:", o.instructions);
  return lines.join("\n");
}
