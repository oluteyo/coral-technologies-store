/** Customer-facing wording for order states. */

export type OrderStatus = "pending" | "confirmed" | "processing" | "shipped" | "completed" | "cancelled";

export const orderStatusLabels: Record<OrderStatus, { label: string; help: string }> = {
  pending: {
    label: "Waiting for confirmation",
    help: "We'll confirm availability and the total with you on WhatsApp or by phone.",
  },
  confirmed: { label: "Confirmed", help: "We've confirmed your order." },
  processing: { label: "Being prepared", help: "We're preparing your order." },
  shipped: { label: "On its way / ready", help: "Your order is out for delivery or ready to collect." },
  completed: { label: "Completed", help: "Your order has been delivered or collected." },
  cancelled: { label: "Cancelled", help: "This order was cancelled. Contact us if this is unexpected." },
};

export type PaymentStatus = "unpaid" | "pending" | "paid" | "partially_paid" | "refunded" | "failed";

export const paymentStatusLabels: Record<PaymentStatus, string> = {
  unpaid: "Not paid yet",
  pending: "Payment in progress",
  paid: "Paid",
  partially_paid: "Partly paid",
  refunded: "Refunded",
  failed: "Payment failed",
};
