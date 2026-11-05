"use client";

import { useState } from "react";
import { adjustStock } from "@/app/admin/actions/inventory";
import { buttonClasses } from "@/components/ui/button";
import { Notice } from "./notice";
import { inputClass, labelClass } from "./ui";
import { useAction } from "./use-action";

const reasons = {
  add: [
    { value: "restock", label: "New stock arrived" },
    { value: "customer_return", label: "Customer return" },
    { value: "adjustment", label: "Correction (stock count)" },
  ],
  remove: [
    { value: "damaged", label: "Damaged / faulty" },
    { value: "adjustment", label: "Correction (stock count)" },
  ],
} as const;

/** Add or remove stock with a reason. Every change is kept in the history. */
export function StockAdjustForm({ products }: { products: { id: string; name: string; stock: number }[] }) {
  const { run, pending, result } = useAction(adjustStock);
  const [direction, setDirection] = useState<"add" | "remove">("add");
  const errors = result && !result.ok ? result.fieldErrors ?? {} : {};

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const f = new FormData(form);
        run(
          { productId: f.get("productId"), direction, quantity: f.get("quantity"), reason: f.get("reason"), note: f.get("note") ?? "" },
          (r) => r.ok && form.reset(),
        );
      }}
      className="grid gap-3 md:grid-cols-[2fr_auto_1fr_1.5fr]"
    >
      <div className="md:col-span-4">
        <label htmlFor="adj-product" className={labelClass}>Product</label>
        <select id="adj-product" name="productId" required className={`${inputClass} mt-1`} defaultValue="">
          <option value="" disabled>Choose a product…</option>
          {products.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.stock} in stock)</option>)}
        </select>
        {errors.productId ? <p className="mt-1 text-xs text-brand-red">Choose a product</p> : null}
      </div>
      <fieldset>
        <legend className={labelClass}>Change</legend>
        <div className="mt-1 flex rounded-lg border border-line bg-surface p-0.5">
          {(["add", "remove"] as const).map((d) => (
            <label key={d} className={`flex-1 cursor-pointer rounded-md px-3 py-1.5 text-center text-sm font-medium ${direction === d ? "bg-brand-navy text-white" : "text-ink-muted"}`}>
              <input type="radio" name="direction" value={d} checked={direction === d} onChange={() => setDirection(d)} className="sr-only" />
              {d === "add" ? "Add" : "Remove"}
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <label htmlFor="adj-qty" className={labelClass}>Quantity</label>
        <input id="adj-qty" name="quantity" inputMode="numeric" required defaultValue="1" className={`${inputClass} mt-1`} />
        {errors.quantity ? <p className="mt-1 text-xs text-brand-red">{errors.quantity}</p> : null}
      </div>
      <div>
        <label htmlFor="adj-reason" className={labelClass}>Reason</label>
        <select id="adj-reason" name="reason" key={direction} className={`${inputClass} mt-1`}>
          {reasons[direction].map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
        </select>
        {errors.reason ? <p className="mt-1 text-xs text-brand-red">{errors.reason}</p> : null}
      </div>
      <div className="md:col-span-3">
        <label htmlFor="adj-note" className={labelClass}>Note</label>
        <input id="adj-note" name="note" maxLength={300} placeholder="e.g. Supplier invoice 1043, or counted 4 on the shelf" className={`${inputClass} mt-1`} />
        {errors.note ? <p className="mt-1 text-xs text-brand-red">{errors.note}</p> : null}
      </div>
      <div className="flex items-end">
        <button type="submit" disabled={pending} className={buttonClasses("primary", "md", "w-full")}>
          {pending ? "Saving…" : direction === "add" ? "Add stock" : "Remove stock"}
        </button>
      </div>
      <div className="md:col-span-4"><Notice result={result} /></div>
    </form>
  );
}
