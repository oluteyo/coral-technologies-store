"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createAddress, makeDefaultAddress, removeAddress } from "@/app/actions/account";
import { buttonClasses } from "@/components/ui/button";
import type { SavedAddress } from "@/components/checkout/checkout-form";
import { KENYAN_COUNTIES } from "@/lib/orders/checkout-schema";

export function AddressManager({ addresses }: { addresses: SavedAddress[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const input = "h-11 w-full rounded-lg border border-line bg-surface px-3 text-ink focus:border-brand-blue focus:outline-none focus:ring-2 focus:ring-brand-blue/20";
  const run = (fn: () => Promise<{ ok: boolean; message?: string; fieldErrors?: Record<string, string> }>, after?: () => void) =>
    start(async () => {
      const r = await fn();
      setErrors(r.ok ? {} : (r.fieldErrors ?? {}));
      setMessage(r.ok ? null : (r.message ?? null));
      if (r.ok) {
        after?.();
        router.refresh();
      }
    });

  const field = (name: string, label: string, el: React.ReactNode) => (
    <label className="block text-sm font-medium text-ink">
      {label}
      <span className="mt-1.5 block">{el}</span>
      {errors[name] ? <span className="mt-1 block text-sm text-brand-red">{errors[name]}</span> : null}
    </label>
  );

  return (
    <div className="space-y-8">
      {addresses.length ? (
        <ul className="grid gap-3 sm:grid-cols-2">
          {addresses.map((a) => (
            <li key={a.id} className="flex flex-col rounded-xl border border-line p-4">
              <p className="flex items-center gap-2 font-semibold text-brand-navy">
                {a.label}
                {a.isDefault ? <span className="rounded-full bg-brand-blue-soft px-2 py-0.5 text-xs text-brand-blue">Default</span> : null}
              </p>
              <p className="mt-1 flex-1 text-sm text-ink-muted">
                {[a.area, a.town, `${a.county} County`].join(", ")}
                {a.building ? <><br />{a.building}</> : null}
                {a.directions ? <><br />{a.directions}</> : null}
              </p>
              <div className="mt-3 flex gap-4 text-sm font-semibold">
                {!a.isDefault ? (
                  <button type="button" disabled={pending} onClick={() => run(() => makeDefaultAddress(a.id))} className="text-brand-blue hover:underline">
                    Make default
                  </button>
                ) : null}
                <button type="button" disabled={pending} onClick={() => run(() => removeAddress(a.id))} className="text-brand-red hover:underline">
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-xl border border-dashed border-line p-5 text-ink-muted">No saved addresses yet.</p>
      )}

      <form
        className="rounded-xl border border-line p-5"
        onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const f = new FormData(form);
          run(
            () =>
              createAddress({
                label: f.get("label"),
                county: f.get("county"),
                town: f.get("town"),
                area: f.get("area"),
                building: f.get("building") ?? "",
                directions: f.get("directions") ?? "",
                isDefault: f.get("isDefault") === "on",
              }),
            () => form.reset(),
          );
        }}
      >
        <h2 className="font-wide text-lg font-bold text-brand-navy-deep">Add an address</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {field("label", "Name for this address", <input name="label" placeholder="e.g. Home, Office" maxLength={40} className={input} />)}
          {field(
            "county",
            "County",
            <select name="county" defaultValue="" className={input}>
              <option value="">Choose your county</option>
              {KENYAN_COUNTIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>,
          )}
          {field("town", "Town", <input name="town" maxLength={50} className={input} />)}
          {field("area", "Estate or area", <input name="area" maxLength={60} className={input} />)}
          {field("building", "Building or street (optional)", <input name="building" maxLength={50} className={input} />)}
          {field("directions", "Directions (optional)", <input name="directions" maxLength={150} className={input} />)}
        </div>
        <label className="mt-4 flex items-center gap-2 text-sm text-ink">
          <input type="checkbox" name="isDefault" className="size-4 accent-brand-blue" /> Use as my default address
        </label>
        {message ? (
          <p role="alert" className="mt-3 text-sm text-brand-red">
            {message}
          </p>
        ) : null}
        <button type="submit" disabled={pending} className={buttonClasses("dark", "md", "mt-4")}>
          {pending ? "Saving…" : "Save address"}
        </button>
      </form>
    </div>
  );
}
