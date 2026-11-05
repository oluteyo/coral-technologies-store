"use client";

import { useState } from "react";
import { changeOrderStatus, markRefunded, recordPayment, saveStaffNotes } from "@/app/admin/actions/orders";
import { buttonClasses } from "@/components/ui/button";
import type { OrderStatus, PaymentStatus } from "@/lib/orders/labels";
import { Notice } from "./notice";
import { inputClass, labelClass } from "./ui";
import { useAction } from "./use-action";

const next: Record<OrderStatus, { to: Exclude<OrderStatus, "pending">; label: string; tone: "primary" | "secondary" }[]> = {
  pending: [{ to: "confirmed", label: "Confirm order", tone: "primary" }],
  confirmed: [
    { to: "processing", label: "Mark as preparing", tone: "primary" },
    { to: "shipped", label: "Mark on its way / ready", tone: "secondary" },
  ],
  processing: [{ to: "shipped", label: "Mark on its way / ready", tone: "primary" }],
  shipped: [{ to: "completed", label: "Mark completed", tone: "primary" }],
  completed: [],
  cancelled: [],
};

/** Status buttons. Confirming takes stock; cancelling a confirmed order returns it. */
export function StatusControls({ orderId, status }: { orderId: string; status: OrderStatus }) {
  const { run, pending, result } = useAction(changeOrderStatus);
  const [note, setNote] = useState("");
  const [confirming, setConfirming] = useState<null | "confirmed" | "cancelled">(null);
  const canCancel = status !== "completed" && status !== "cancelled";

  const go = (to: string) => run({ orderId, to, note }, (r) => r.ok && (setNote(""), setConfirming(null)));

  if (!next[status].length && !canCancel) {
    return <p className="text-sm text-ink-muted">This order is {status}. No further changes.</p>;
  }

  return (
    <div className="space-y-3">
      {confirming ? (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">
          {confirming === "confirmed" ? (
            <p>
              <strong>Confirm only after speaking to the customer.</strong> This takes the items out of stock.
            </p>
          ) : (
            <p>
              <strong>Cancel this order?</strong>{" "}
              {status === "pending" ? "Stock isn't affected." : "The items go back into stock."} This can&apos;t be undone.
            </p>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={pending}
              onClick={() => go(confirming)}
              className={buttonClasses(confirming === "cancelled" ? "secondary" : "primary", "md", confirming === "cancelled" ? "!border-brand-red !text-brand-red" : "")}
            >
              {pending ? "Saving…" : confirming === "confirmed" ? "Yes, confirm" : "Yes, cancel order"}
            </button>
            <button type="button" onClick={() => setConfirming(null)} className={buttonClasses("secondary", "md")}>
              Go back
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {next[status].map((n) => (
            <button
              key={n.to}
              type="button"
              disabled={pending}
              onClick={() => (n.to === "confirmed" ? setConfirming("confirmed") : go(n.to))}
              className={buttonClasses(n.tone, "md")}
            >
              {n.label}
            </button>
          ))}
          {canCancel ? (
            <button
              type="button"
              disabled={pending}
              onClick={() => setConfirming("cancelled")}
              className={buttonClasses("secondary", "md", "!text-brand-red hover:!border-brand-red")}
            >
              Cancel order
            </button>
          ) : null}
        </div>
      )}
      <div>
        <label htmlFor="status-note" className={labelClass}>
          Note for the history (optional)
        </label>
        <input id="status-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder="e.g. Confirmed on WhatsApp, collecting Saturday" className={`${inputClass} mt-1`} />
      </div>
      <Notice result={result} />
    </div>
  );
}

/** Record cash, M-Pesa or bank payments received outside the website. */
export function PaymentControls({
  orderId,
  balanceKes,
  paymentStatus,
  orderStatus,
}: {
  orderId: string;
  balanceKes: number;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
}) {
  const pay = useAction(recordPayment);
  const refund = useAction(markRefunded);
  const [method, setMethod] = useState("mpesa");
  const [refunding, setRefunding] = useState(false);
  const errors = pay.result && !pay.result.ok ? pay.result.fieldErrors ?? {} : {};

  if (orderStatus === "cancelled" || paymentStatus === "refunded") {
    return <p className="text-sm text-ink-muted">{paymentStatus === "refunded" ? "Refunded." : "Order cancelled."} No payments can be recorded.</p>;
  }

  return (
    <div className="space-y-4">
      {balanceKes > 0 ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const form = e.currentTarget;
            pay.run(
              {
                orderId,
                method: f.get("method"),
                amountKes: f.get("amountKes"),
                reference: f.get("reference") ?? "",
                payerPhone: f.get("payerPhone") ?? "",
              },
              (r) => r.ok && form.reset(),
            );
          }}
          className="grid gap-3 sm:grid-cols-2"
        >
          <div>
            <label htmlFor="pay-method" className={labelClass}>Method</label>
            <select id="pay-method" name="method" value={method} onChange={(e) => setMethod(e.target.value)} className={`${inputClass} mt-1`}>
              <option value="mpesa">M-Pesa</option>
              <option value="cash">Cash</option>
              <option value="bank_transfer">Bank transfer</option>
              <option value="card">Card</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div>
            <label htmlFor="pay-amount" className={labelClass}>Amount (KES)</label>
            <input id="pay-amount" name="amountKes" inputMode="numeric" defaultValue={balanceKes} className={`${inputClass} mt-1`} aria-invalid={errors.amountKes ? true : undefined} />
            {errors.amountKes ? <p className="mt-1 text-xs text-brand-red">{errors.amountKes}</p> : null}
          </div>
          <div>
            <label htmlFor="pay-ref" className={labelClass}>{method === "mpesa" ? "M-Pesa code" : "Reference (optional)"}</label>
            <input id="pay-ref" name="reference" maxLength={40} placeholder={method === "mpesa" ? "e.g. SGH12AB3CD" : ""} className={`${inputClass} mt-1 uppercase`} aria-invalid={errors.reference ? true : undefined} />
            {errors.reference ? <p className="mt-1 text-xs text-brand-red">{errors.reference}</p> : null}
          </div>
          {method === "mpesa" ? (
            <div>
              <label htmlFor="pay-phone" className={labelClass}>Paid from (optional)</label>
              <input id="pay-phone" name="payerPhone" inputMode="tel" placeholder="0712 345 678" className={`${inputClass} mt-1`} />
              {errors.payerPhone ? <p className="mt-1 text-xs text-brand-red">{errors.payerPhone}</p> : null}
            </div>
          ) : null}
          <div className="sm:col-span-2">
            <button type="submit" disabled={pay.pending} className={buttonClasses("primary", "md")}>
              {pay.pending ? "Saving…" : "Record payment"}
            </button>
          </div>
        </form>
      ) : (
        <p className="text-sm text-green-800">Paid in full.</p>
      )}
      <Notice result={pay.result} />

      {paymentStatus === "paid" || paymentStatus === "partially_paid" ? (
        refunding ? (
          <div className="rounded-lg border border-line p-3">
            <p className="text-sm">Mark this order as refunded? Record what was returned in the note.</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" disabled={refund.pending} onClick={() => refund.run({ orderId, note: "Refunded" })} className={buttonClasses("secondary", "md", "!text-brand-red")}>
                Yes, mark refunded
              </button>
              <button type="button" onClick={() => setRefunding(false)} className={buttonClasses("secondary", "md")}>Go back</button>
            </div>
          </div>
        ) : (
          <button type="button" onClick={() => setRefunding(true)} className="text-sm font-medium text-ink-muted underline hover:text-brand-red">
            Mark as refunded
          </button>
        )
      ) : null}
      <Notice result={refund.result} />
    </div>
  );
}

export function StaffNotes({ orderId, notes }: { orderId: string; notes: string | null }) {
  const { run, pending, result } = useAction(saveStaffNotes);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run({ orderId, notes: new FormData(e.currentTarget).get("notes") ?? "" });
      }}
      className="space-y-2"
    >
      <label htmlFor="staff-notes" className="sr-only">Staff notes</label>
      <textarea id="staff-notes" name="notes" rows={3} maxLength={2000} defaultValue={notes ?? ""} placeholder="Only staff see these notes." className={`${inputClass} h-auto py-2`} />
      <div className="flex items-center gap-3">
        <button type="submit" disabled={pending} className={buttonClasses("secondary", "md")}>{pending ? "Saving…" : "Save notes"}</button>
      </div>
      <Notice result={result} />
    </form>
  );
}
