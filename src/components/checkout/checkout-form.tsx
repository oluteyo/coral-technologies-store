"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertTriangle, Loader2, ShoppingBag, Store, Truck } from "lucide-react";
import { placeOrder } from "@/app/actions/orders";
import { buttonClasses } from "@/components/ui/button";
import { cart } from "@/lib/cart/store";
import { useCartDetails } from "@/lib/cart/use-cart-details";
import { formatKes } from "@/lib/catalog/format";
import { checkoutDetailsSchema, type CheckoutDetails } from "@/lib/orders/checkout-schema";

export function CheckoutForm({ shopAddress }: { shopAddress: string }) {
  const view = useCartDetails();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [formError, setFormError] = useState<string | null>(null);
  // Set synchronously on the first click, so fast double-clicks can't send
  // the order twice before React re-renders the disabled button.
  const submitting = useRef(false);

  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors },
  } = useForm<CheckoutDetails>({
    resolver: zodResolver(checkoutDetailsSchema),
    defaultValues: {
      fullName: "",
      phone: "",
      email: "",
      fulfilment: "delivery",
      deliveryLocation: "",
      instructions: "",
      website: "",
    },
    mode: "onTouched",
  });

  const fulfilment = useWatch({ control, name: "fulfilment" });
  const deliveryFee = fulfilment === "delivery" ? view.deliveryFeeKes : 0;
  const total = view.subtotalKes + deliveryFee;

  if (view.rows.length === 0) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center py-6 text-center">
        <ShoppingBag className="size-12 text-ink-subtle" aria-hidden="true" />
        <h2 className="mt-4 font-wide text-xl font-bold text-brand-navy">Your cart is empty</h2>
        <p className="mt-2 text-ink-muted">Add a product to your cart before checking out.</p>
        <Link href="/shop" className={buttonClasses("primary", "lg", "mt-6")}>
          Browse products
        </Link>
      </div>
    );
  }

  if (view.status === "loading") {
    return <div className="h-96 animate-pulse rounded-2xl bg-mist" aria-busy="true" aria-label="Loading checkout" />;
  }

  if (view.status === "error" || view.hasIssues) {
    return (
      <div className="rounded-2xl border border-line p-6">
        <p className="flex items-center gap-2 font-semibold text-brand-navy">
          <AlertTriangle className="size-5 text-amber-700" aria-hidden="true" />
          {view.status === "error"
            ? "We couldn't load current prices for your cart."
            : "Some items in your cart need attention."}
        </p>
        <p className="mt-1 text-ink-muted">
          {view.status === "error"
            ? "Check your connection and try again."
            : "An item has sold out or has less stock than your cart asks for."}
        </p>
        <Link href="/cart" className={buttonClasses("primary", "md", "mt-4")}>
          Review your cart
        </Link>
      </div>
    );
  }

  const placeValidOrder = (details: CheckoutDetails) => {
    setFormError(null);
    startTransition(async () => {
      try {
        const result = await placeOrder({
          details,
          lines: view.rows.map((r) => ({ productId: r.line.productId, quantity: r.line.quantity })),
          expectedTotalKes: total,
        });
        if (result.ok) {
          cart.clear();
          router.replace(`/order/${result.accessToken}`);
          return; // stay locked while the confirmation page opens
        }
        setFormError(result.message);
        for (const [field, message] of Object.entries(result.fieldErrors ?? {})) {
          if (message) setError(field as keyof CheckoutDetails, { message });
        }
        if (result.refresh) view.reload();
      } catch {
        setFormError("We couldn't reach the shop's system. Check your connection and try again.");
      }
      submitting.current = false;
    });
  };

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting.current) return;
    submitting.current = true;
    void handleSubmit(placeValidOrder, () => {
      submitting.current = false; // invalid form: let the customer fix it and retry
    })(e);
  };

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-8 lg:grid-cols-[1fr_24rem] lg:items-start">
      <div className="space-y-8">
        <fieldset className="space-y-4">
          <legend className="font-wide text-lg font-bold text-brand-navy">Your details</legend>
          <Field label="Full name" error={errors.fullName?.message} id="fullName">
            {(a11y) => (
              <input
                {...a11y}
                id="fullName"
                autoComplete="name"
                {...register("fullName")}
                className={inputClass(errors.fullName)}
              />
            )}
          </Field>
          <Field
            label="Phone number"
            hint="We'll use this to confirm your order."
            error={errors.phone?.message}
            id="phone"
          >
            {(a11y) => (
              <input
                {...a11y}
                id="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="0712 345 678"
                {...register("phone")}
                className={inputClass(errors.phone)}
              />
            )}
          </Field>
          <Field label="Email (optional)" error={errors.email?.message} id="email">
            {(a11y) => (
              <input
                {...a11y}
                id="email"
                type="email"
                autoComplete="email"
                {...register("email")}
                className={inputClass(errors.email)}
              />
            )}
          </Field>
        </fieldset>

        <fieldset>
          <legend className="font-wide text-lg font-bold text-brand-navy">Delivery or collection</legend>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <Choice value="delivery" register={register} checked={fulfilment === "delivery"} icon={<Truck className="size-5" aria-hidden="true" />}
              title="Delivery" detail={formatKes(view.deliveryFeeKes)} />
            <Choice value="collection" register={register} checked={fulfilment === "collection"} icon={<Store className="size-5" aria-hidden="true" />}
              title="Collect from the shop" detail="Free" />
          </div>
          {fulfilment === "delivery" ? (
            <div className="mt-4">
              <Field
                label="Delivery location"
                hint="Area, building or landmark."
                error={errors.deliveryLocation?.message}
                id="deliveryLocation"
              >
                {(a11y) => (
                  <input
                    {...a11y}
                    id="deliveryLocation"
                    autoComplete="street-address"
                    placeholder="e.g. Westlands, Nairobi"
                    {...register("deliveryLocation")}
                    className={inputClass(errors.deliveryLocation)}
                  />
                )}
              </Field>
            </div>
          ) : (
            <p className="mt-4 rounded-lg bg-mist px-4 py-3 text-sm text-ink-muted">
              Collect from {shopAddress} once we&apos;ve confirmed your order.
            </p>
          )}
        </fieldset>

        <Field label="Additional instructions (optional)" error={errors.instructions?.message} id="instructions">
          {(a11y) => (
            <textarea
              {...a11y}
              id="instructions"
              rows={3}
              {...register("instructions")}
              className={`${inputClass(errors.instructions)} h-auto py-2.5`}
            />
          )}
        </Field>

        {/* Honeypot: hidden from people and screen readers. */}
        <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <label htmlFor="website">Leave this empty</label>
          <input id="website" tabIndex={-1} autoComplete="off" {...register("website")} />
        </div>
      </div>

      <aside className="rounded-2xl border border-line bg-mist p-5 lg:sticky lg:top-40">
        <h2 className="font-wide text-lg font-bold text-brand-navy">Your order</h2>
        <ul className="mt-4 space-y-3 text-sm">
          {view.rows.map((r) => (
            <li key={r.line.productId} className="flex justify-between gap-3">
              <span className="text-ink">
                {r.product?.name} <span className="text-ink-subtle">× {r.line.quantity}</span>
              </span>
              <span className="tabular shrink-0 font-medium text-ink">{formatKes(r.lineTotalKes)}</span>
            </li>
          ))}
        </ul>
        <dl className="tabular mt-4 space-y-2 border-t border-line pt-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-ink-muted">Subtotal</dt>
            <dd className="text-ink">{formatKes(view.subtotalKes)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-ink-muted">{fulfilment === "delivery" ? "Delivery" : "Collection"}</dt>
            <dd className="text-ink">{deliveryFee ? formatKes(deliveryFee) : "Free"}</dd>
          </div>
          <div className="flex justify-between border-t border-line pt-2 text-base">
            <dt className="font-bold text-brand-navy">Total</dt>
            <dd className="font-extrabold text-brand-navy">{formatKes(total)}</dd>
          </div>
        </dl>

        {formError ? (
          <p role="alert" className="mt-4 flex gap-2 rounded-lg bg-amber-100 p-3 text-sm text-amber-900">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            {formError}
          </p>
        ) : null}

        <button type="submit" disabled={pending} className={buttonClasses("primary", "lg", "mt-5 w-full")}>
          {pending ? <Loader2 className="size-5 animate-spin" aria-hidden="true" /> : null}
          {pending ? "Placing order…" : "Place order"}
        </button>
        <p className="mt-3 text-xs leading-relaxed text-ink-muted">
          Next, you&apos;ll send your order to us on WhatsApp. Nothing is paid now. We confirm
          availability and the total with you first.
        </p>
      </aside>
    </form>
  );
}

const inputClass = (error?: unknown) =>
  `h-11 w-full rounded-lg border bg-surface px-3 text-ink focus:outline-none focus:ring-2 ${
    error ? "border-brand-red focus:ring-brand-red/20" : "border-line focus:border-brand-blue focus:ring-brand-blue/20"
  }`;

type A11y = { "aria-describedby"?: string; "aria-invalid"?: boolean };

/** Label, hint and error for one input; the input gets the matching aria links. */
function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: (a11y: A11y) => React.ReactNode;
}) {
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-ink">
        {label}
      </label>
      {hint ? (
        <p id={`${id}-hint`} className="mt-0.5 text-xs text-ink-subtle">
          {hint}
        </p>
      ) : null}
      <div className="mt-1.5">{children({ "aria-describedby": describedBy, "aria-invalid": error ? true : undefined })}</div>
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-brand-red">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function Choice({
  value,
  register,
  checked,
  icon,
  title,
  detail,
}: {
  value: "delivery" | "collection";
  register: ReturnType<typeof useForm<CheckoutDetails>>["register"];
  checked: boolean;
  icon: React.ReactNode;
  title: string;
  detail: string;
}) {
  return (
    <label
      className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition-colors ${
        checked ? "border-brand-blue bg-brand-blue-soft" : "border-line bg-surface hover:border-brand-blue"
      }`}
    >
      <input type="radio" value={value} {...register("fulfilment")} className="size-4 accent-brand-blue" />
      <span className="text-brand-blue">{icon}</span>
      <span className="flex-1">
        <span className="block font-semibold text-brand-navy">{title}</span>
        <span className="tabular block text-sm text-ink-muted">{detail}</span>
      </span>
    </label>
  );
}
