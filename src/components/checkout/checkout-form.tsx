"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { useForm, useWatch, type FieldPath } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertTriangle, Check, ChevronLeft, Loader2, Lock, ShoppingBag, Store, Truck } from "lucide-react";
import { placeOrder } from "@/app/actions/orders";
import { ProductImage } from "@/components/catalog/product-image";
import { buttonClasses } from "@/components/ui/button";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";
import { cart } from "@/lib/cart/store";
import { useCartDetails } from "@/lib/cart/use-cart-details";
import { cardSpecs } from "@/lib/catalog/card-specs";
import { conditionLabel, formatKes } from "@/lib/catalog/format";
import { checkoutDetailsSchema, deliveryAddressLine, KENYAN_COUNTIES, type CheckoutDetails } from "@/lib/orders/checkout-schema";

export type SavedAddress = {
  id: string;
  label: string;
  county: string;
  town: string;
  area: string;
  building: string | null;
  directions: string | null;
  isDefault: boolean;
};

const STEPS = [
  { title: "Your details", fields: ["fullName", "phone", "email"] },
  { title: "Delivery method", fields: ["fulfilment", "county", "town", "area", "building", "directions", "instructions"] },
  { title: "Review and place order", fields: [] },
] as const satisfies readonly { title: string; fields: readonly FieldPath<CheckoutDetails>[] }[];

/**
 * WhatsApp-first checkout in three steps: details, delivery method, review.
 *
 * "Place order on WhatsApp" first saves the order on the server (details
 * checked again, prices recalculated, stock checked, a reference created,
 * the order and its items saved as pending confirmation). Only then is
 * WhatsApp opened with a message built from the saved order, and the
 * confirmation page shown. Nothing is paid here, and opening WhatsApp
 * doesn't complete the order.
 */
export function CheckoutForm({
  shopAddress,
  customer,
  addresses = [],
}: {
  shopAddress: string;
  /** Signed-in customers: their saved name, phone and email. */
  customer?: { name: string; phone: string; email: string };
  addresses?: SavedAddress[];
}) {
  const view = useCartDetails();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [formError, setFormError] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const [saveAddress, setSaveAddress] = useState(false);
  // Set synchronously on the first click, so fast double-clicks can't send
  // the order twice before React re-renders the disabled button.
  const submitting = useRef(false);
  const top = useRef<HTMLDivElement>(null);
  const preferred = addresses.find((a) => a.isDefault) ?? addresses[0];

  const {
    register,
    handleSubmit,
    setError,
    setValue,
    trigger,
    control,
    getValues,
    formState: { errors },
  } = useForm<CheckoutDetails>({
    resolver: zodResolver(checkoutDetailsSchema),
    defaultValues: {
      fullName: customer?.name ?? "",
      phone: customer?.phone ?? "",
      email: customer?.email ?? "",
      fulfilment: "collection",
      county: (preferred?.county as CheckoutDetails["county"]) ?? "",
      town: preferred?.town ?? "",
      area: preferred?.area ?? "",
      building: preferred?.building ?? "",
      directions: preferred?.directions ?? "",
      instructions: "",
      website: "",
    },
    mode: "onTouched",
  });

  const fulfilment = useWatch({ control, name: "fulfilment" });
  const values = useWatch({ control });
  const deliveryFee = fulfilment === "delivery" ? view.deliveryFeeKes : 0;
  const total = view.subtotalKes + deliveryFee;

  if (view.rows.length === 0) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center py-6 text-center">
        <ShoppingBag className="size-12 text-ink-subtle" aria-hidden="true" />
        <h2 className="mt-4 font-wide text-xl font-bold text-ink">Your cart is empty</h2>
        <p className="mt-2 text-ink-muted">Add a product to your cart before checking out.</p>
        <Link href="/shop" className={buttonClasses("primary", "lg", "mt-6")}>
          Browse products
        </Link>
      </div>
    );
  }

  if (view.status === "loading") {
    return <div className="h-96 animate-pulse rounded-lg bg-mist" aria-busy="true" aria-label="Loading checkout" />;
  }

  if (view.status === "error" || view.hasIssues) {
    return (
      <div className="rounded-lg border border-line p-6">
        <p className="flex items-center gap-2 font-semibold text-ink">
          <AlertTriangle className="size-5 text-amber-700 dark:text-amber-400" aria-hidden="true" />
          {view.status === "error" ? "We couldn't load current prices for your cart." : "Some items in your cart need attention."}
        </p>
        <p className="mt-1 text-ink-muted">
          {view.status === "error" ? "Check your connection and try again." : "An item has sold out or has less stock than your cart asks for."}
        </p>
        <Link href="/cart" className={buttonClasses("primary", "md", "mt-4")}>
          Review your cart
        </Link>
      </div>
    );
  }

  const goTo = (n: number) => {
    setStep(n);
    setFormError(null);
    requestAnimationFrame(() => {
      top.current?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
      top.current?.querySelector<HTMLElement>("[data-step-heading]")?.focus();
    });
  };

  const next = async () => {
    const ok = await trigger([...STEPS[step].fields]);
    if (ok) goTo(step + 1);
  };

  const placeValidOrder = (details: CheckoutDetails) => {
    setFormError(null);
    // Open the WhatsApp tab now, while the click still counts as the
    // customer's action (browsers block tabs opened later). It is pointed at
    // WhatsApp only after the order has been saved.
    const tab = window.open("", "_blank");
    startTransition(async () => {
      try {
        const result = await placeOrder({
          details,
          lines: view.rows.map((r) => ({ productId: r.line.productId, quantity: r.line.quantity })),
          expectedTotalKes: total,
          saveAddress: saveAddress && details.fulfilment === "delivery",
        });
        if (result.ok) {
          cart.clear();
          if (tab) {
            tab.opener = null;
            tab.location.href = result.whatsappUrl;
          }
          router.replace(`/order/${result.accessToken}${tab ? "?whatsapp=opened" : ""}`);
          return; // stay locked while the confirmation page opens
        }
        tab?.close();
        setFormError(result.message);
        let firstStep = -1;
        for (const [field, message] of Object.entries(result.fieldErrors ?? {})) {
          if (!message) continue;
          setError(field as keyof CheckoutDetails, { message });
          const s = STEPS.findIndex((x) => (x.fields as readonly string[]).includes(field));
          if (s >= 0 && (firstStep < 0 || s < firstStep)) firstStep = s;
        }
        if (firstStep >= 0) setStep(firstStep);
        if (result.refresh) view.reload();
      } catch {
        tab?.close();
        setFormError("We couldn't reach the shop's system. Check your connection and try again.");
      }
      submitting.current = false;
    });
  };

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (step < STEPS.length - 1) {
      void next();
      return;
    }
    if (submitting.current) return;
    submitting.current = true;
    void handleSubmit(placeValidOrder, (errs) => {
      submitting.current = false; // invalid form: show the step with the problem
      const s = STEPS.findIndex((x) => (x.fields as readonly string[]).some((f) => f in errs));
      if (s >= 0) goTo(s);
    })(e);
  };

  const applyAddress = (a: SavedAddress) => {
    setValue("county", a.county as CheckoutDetails["county"], { shouldValidate: true });
    setValue("town", a.town, { shouldValidate: true });
    setValue("area", a.area, { shouldValidate: true });
    setValue("building", a.building ?? "");
    setValue("directions", a.directions ?? "");
  };

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-8 lg:grid-cols-[1fr_24rem] lg:items-start">
      <div ref={top} className="scroll-mt-44 min-w-0">
        <ol className="mb-6 grid grid-cols-3 gap-2" aria-label="Checkout steps">
          {STEPS.map((s, i) => {
            const done = i < step;
            const current = i === step;
            return (
              <li key={s.title}>
                <button
                  type="button"
                  disabled={i > step}
                  onClick={() => goTo(i)}
                  aria-current={current ? "step" : undefined}
                  className="group flex w-full flex-col gap-2 text-left disabled:cursor-default"
                >
                  <span className={`h-1 rounded-full ${done || current ? "bg-brand-red" : "bg-line"}`} />
                  <span className={`flex items-center gap-1.5 text-xs font-semibold sm:text-sm ${current ? "text-ink" : done ? "text-ink-muted group-hover:text-brand-blue" : "text-ink-subtle"}`}>
                    {done ? <Check className="size-3.5" aria-hidden="true" /> : <span className="tabular">{i + 1}.</span>}
                    <span className={current ? "" : "hidden sm:inline"}>{s.title}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>

        <div className="rounded-2xl border border-line/80 bg-surface/80 p-5 shadow-card backdrop-blur sm:p-7">
          <h2 data-step-heading tabIndex={-1} className="font-wide text-xl font-extrabold text-ink focus:outline-none">
            {STEPS[step].title}
          </h2>

          {/* Step 1 */}
          <div className={step === 0 ? "mt-5 space-y-4" : "hidden"}>
            <Field label="Full name" error={errors.fullName?.message} id="fullName">
              {(a11y) => <input {...a11y} id="fullName" autoComplete="name" {...register("fullName")} className={inputClass(errors.fullName)} />}
            </Field>
            <Field label="Phone number" hint="A Kenyan mobile number. We use it to confirm your order." error={errors.phone?.message} id="phone">
              {(a11y) => (
                <input {...a11y} id="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="0712 345 678" {...register("phone")} className={inputClass(errors.phone)} />
              )}
            </Field>
            <Field label="Email address (optional)" error={errors.email?.message} id="email">
              {(a11y) => <input {...a11y} id="email" type="email" autoComplete="email" {...register("email")} className={inputClass(errors.email)} />}
            </Field>
            {!customer ? (
              <p className="text-sm text-ink-muted">
                No account needed.{" "}
                <Link href="/account/login?next=/checkout" className="font-semibold text-brand-blue hover:underline">
                  Sign in
                </Link>{" "}
                to save your orders and addresses.
              </p>
            ) : null}
          </div>

          {/* Step 2 */}
          <div className={step === 1 ? "mt-5" : "hidden"}>
            <fieldset>
              <legend className="sr-only">Store pickup or delivery</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                <Choice value="collection" register={register} checked={fulfilment === "collection"} icon={<Store className="size-5" aria-hidden="true" />} title="Store pickup" detail="Free" />
                <Choice
                  value="delivery"
                  register={register}
                  checked={fulfilment === "delivery"}
                  icon={<Truck className="size-5" aria-hidden="true" />}
                  title="Delivery"
                  detail={view.deliveryFeeKes > 0 ? formatKes(view.deliveryFeeKes) : "Cost confirmed on WhatsApp"}
                />
              </div>
            </fieldset>

            {fulfilment === "collection" ? (
              <div className="mt-5 rounded-2xl bg-paper/80 p-4 text-sm">
                <p className="font-semibold text-ink">Coral Technologies</p>
                <p className="mt-0.5 text-ink-muted">{shopAddress}</p>
                <p className="mt-2 text-ink-muted">We&apos;ll tell you on WhatsApp when your order is ready to collect.</p>
              </div>
            ) : (
              <div className="mt-5 space-y-4">
                {addresses.length ? (
                  <div>
                    <p className="text-sm font-medium text-ink">Your saved addresses</p>
                    <ul className="mt-2 flex flex-wrap gap-2">
                      {addresses.map((a) => (
                        <li key={a.id}>
                          <button type="button" onClick={() => applyAddress(a)} className="rounded-full border border-line px-3.5 py-1.5 text-sm font-medium text-ink hover:border-brand-navy">
                            {a.label}: {a.area}, {a.town}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="County" error={errors.county?.message} id="county">
                    {(a11y) => (
                      <select {...a11y} id="county" autoComplete="address-level1" {...register("county")} className={inputClass(errors.county)}>
                        <option value="">Choose your county</option>
                        {KENYAN_COUNTIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    )}
                  </Field>
                  <Field label="Town" error={errors.town?.message} id="town">
                    {(a11y) => <input {...a11y} id="town" autoComplete="address-level2" placeholder="e.g. Nairobi" {...register("town")} className={inputClass(errors.town)} />}
                  </Field>
                  <Field label="Estate or area" error={errors.area?.message} id="area">
                    {(a11y) => <input {...a11y} id="area" autoComplete="address-level3" placeholder="e.g. Westlands" {...register("area")} className={inputClass(errors.area)} />}
                  </Field>
                  <Field label="Building or street (optional)" error={errors.building?.message} id="building">
                    {(a11y) => <input {...a11y} id="building" autoComplete="address-line1" placeholder="e.g. Mpaka Road, Block B" {...register("building")} className={inputClass(errors.building)} />}
                  </Field>
                </div>
                <Field label="Additional directions (optional)" hint="A landmark or gate colour helps the rider find you." error={errors.directions?.message} id="directions">
                  {(a11y) => <textarea {...a11y} id="directions" rows={2} {...register("directions")} className={`${inputClass(errors.directions)} h-auto py-2.5`} />}
                </Field>
                {customer ? (
                  <label className="flex items-center gap-2 text-sm text-ink">
                    <input type="checkbox" checked={saveAddress} onChange={(e) => setSaveAddress(e.target.checked)} className="size-4 accent-brand-blue" />
                    Save this address to my account
                  </label>
                ) : null}
                <p className="text-sm text-ink-muted">
                  {view.deliveryFeeKes > 0
                    ? `Delivery fee: ${formatKes(view.deliveryFeeKes)}. We confirm the delivery time with you on WhatsApp.`
                    : "We confirm the delivery cost and time with you on WhatsApp before you pay."}
                </p>
              </div>
            )}

            <div className="mt-5">
              <Field label="Order notes (optional)" error={errors.instructions?.message} id="instructions">
                {(a11y) => <textarea {...a11y} id="instructions" rows={2} {...register("instructions")} className={`${inputClass(errors.instructions)} h-auto py-2.5`} />}
              </Field>
            </div>
          </div>

          {/* Step 3 */}
          {step === 2 ? (
            <div className="mt-5 space-y-5">
              <ul className="divide-y divide-line rounded-xl border border-line" aria-label="Items">
                {view.rows.map((r) => {
                  const p = r.product;
                  if (!p) return null;
                  const variant = cardSpecs(p).slice(0, 3).map((x) => x.text).join(" · ");
                  return (
                    <li key={r.line.productId} className="flex gap-3 p-3">
                      <span className="relative size-16 shrink-0 overflow-hidden rounded-lg bg-tile">
                        <ProductImage baseUrl={p.image?.baseUrl} publicId={p.image?.publicId} alt="" sizes="64px" kind={p.category.kind} compact className="p-1.5 mix-blend-multiply" />
                      </span>
                      <span className="min-w-0 flex-1 text-sm">
                        <span className="block font-semibold text-ink">{p.name}</span>
                        {variant ? <span className="block text-xs text-ink-muted">{variant}</span> : null}
                        <span className="mt-0.5 block text-xs text-ink-subtle">
                          {[conditionLabel(p.condition), `Qty ${r.line.quantity}`, `${formatKes(p.priceKes)} each`].filter(Boolean).join(" · ")}
                        </span>
                      </span>
                      <span className="tabular shrink-0 text-sm font-bold text-ink">{formatKes(r.lineTotalKes)}</span>
                    </li>
                  );
                })}
              </ul>
              <dl className="grid gap-px overflow-hidden rounded-xl border border-line bg-line text-sm sm:grid-cols-2">
                <Review label="Name" value={values.fullName ?? ""} onEdit={() => goTo(0)} />
                <Review label="Phone" value={values.phone ?? ""} onEdit={() => goTo(0)} />
                {values.email ? <Review label="Email" value={values.email} onEdit={() => goTo(0)} /> : null}
                <Review
                  label={fulfilment === "delivery" ? "Delivery to" : "Store pickup"}
                  value={fulfilment === "delivery" ? deliveryAddressLine(getValues()) : shopAddress}
                  onEdit={() => goTo(1)}
                />
                {fulfilment === "delivery" && values.directions ? <Review label="Directions" value={values.directions} onEdit={() => goTo(1)} /> : null}
                {values.instructions ? <Review label="Notes" value={values.instructions} onEdit={() => goTo(1)} /> : null}
              </dl>
            </div>
          ) : null}

          {/* Honeypot: hidden from people and screen readers. */}
          <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
            <label htmlFor="website">Leave this empty</label>
            <input id="website" tabIndex={-1} autoComplete="off" {...register("website")} />
          </div>

          {formError ? (
            <p role="alert" className="mt-5 flex gap-2 rounded-lg bg-amber-100 p-3 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-300">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              {formError}
            </p>
          ) : null}

          <div className="mt-6 flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
            {step > 0 ? (
              <button type="button" onClick={() => goTo(step - 1)} className="inline-flex items-center gap-1 text-sm font-semibold text-ink hover:text-brand-blue">
                <ChevronLeft className="size-4" aria-hidden="true" /> Back
              </button>
            ) : (
              <Link href="/cart" className="inline-flex items-center gap-1 text-sm font-semibold text-ink hover:text-brand-blue">
                <ChevronLeft className="size-4" aria-hidden="true" /> Back to cart
              </Link>
            )}
            {step < STEPS.length - 1 ? (
              <button type="submit" className={buttonClasses("dark", "lg", "w-full sm:w-auto")}>
                Continue
              </button>
            ) : (
              <button type="submit" disabled={pending} className={buttonClasses("whatsapp", "lg", "w-full sm:w-auto")}>
                {pending ? <Loader2 className="size-5 animate-spin" aria-hidden="true" /> : <WhatsAppIcon />}
                {pending ? "Saving your order…" : "Place order on WhatsApp"}
              </button>
            )}
          </div>
          {step === STEPS.length - 1 ? (
            <p className="mt-3 text-xs leading-relaxed text-ink-muted">
              Your order is saved with a reference first, then WhatsApp opens with the details. Press send in WhatsApp. Nothing is
              paid now: we confirm availability, the total and payment with you.
            </p>
          ) : null}
        </div>
      </div>

      <aside className="rounded-2xl border border-line/80 bg-paper/80 p-5 shadow-card backdrop-blur lg:sticky lg:top-44">
        <h2 className="font-wide text-lg font-bold text-ink">Order summary</h2>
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
            <dt className="text-ink-muted">{fulfilment === "delivery" ? "Delivery" : "Store pickup"}</dt>
            <dd className="text-ink">{deliveryFee ? formatKes(deliveryFee) : "Free"}</dd>
          </div>
          <div className="flex justify-between border-t border-line pt-2 text-base">
            <dt className="font-bold text-ink">Total</dt>
            <dd className="font-extrabold text-ink">{formatKes(total)}</dd>
          </div>
        </dl>
        <p className="mt-4 flex gap-2 text-xs text-ink-muted">
          <Lock className="size-3.5 shrink-0" aria-hidden="true" />
          Prices and stock are checked again when you place the order.
        </p>
      </aside>
    </form>
  );
}

const inputClass = (error?: unknown) =>
  `h-11 w-full rounded-xl border bg-surface/85 px-3 text-ink focus:outline-none focus:ring-2 ${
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

function Review({ label, value, onEdit }: { label: string; value: string; onEdit: () => void }) {
  return (
    <div className="flex items-start justify-between gap-3 bg-surface p-4">
      <div className="min-w-0">
        <dt className="text-xs font-medium text-ink-subtle">{label}</dt>
        <dd className="mt-0.5 break-words text-ink">{value}</dd>
      </div>
      <button type="button" onClick={onEdit} className="shrink-0 text-xs font-semibold text-brand-blue hover:underline" aria-label={`Change ${label.toLowerCase()}`}>
        Change
      </button>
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
      className={`flex cursor-pointer items-center gap-3 rounded-xl border-2 p-4 transition-colors ${
        checked ? "border-brand-red bg-brand-red-soft" : "border-line bg-surface hover:border-brand-red"
      }`}
    >
      <input type="radio" value={value} {...register("fulfilment")} className="size-4 accent-brand-red" />
      <span className="text-ink">{icon}</span>
      <span className="flex-1">
        <span className="block font-semibold text-ink">{title}</span>
        <span className="tabular block text-sm text-ink-muted">{detail}</span>
      </span>
    </label>
  );
}
