import { Badge, type Tone } from "./ui";
import { orderStatusLabels, paymentStatusLabels, type OrderStatus, type PaymentStatus } from "@/lib/orders/labels";

const orderTone: Record<OrderStatus, Tone> = {
  pending: "amber",
  confirmed: "blue",
  processing: "blue",
  shipped: "blue",
  completed: "green",
  cancelled: "neutral",
};

/** Staff-facing short labels (customers see the longer wording). */
export const orderStatusShort: Record<OrderStatus, string> = {
  pending: "New",
  confirmed: "Confirmed",
  processing: "Preparing",
  shipped: "On its way / ready",
  completed: "Completed",
  cancelled: "Cancelled",
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <Badge tone={orderTone[status]}>{orderStatusShort[status]}</Badge>;
}

const payTone: Record<PaymentStatus, Tone> = {
  unpaid: "neutral",
  pending: "amber",
  paid: "green",
  partially_paid: "amber",
  refunded: "red",
  failed: "red",
};

export function PaymentBadge({ status }: { status: PaymentStatus }) {
  return <Badge tone={payTone[status]}>{paymentStatusLabels[status]}</Badge>;
}

export { orderStatusLabels };
