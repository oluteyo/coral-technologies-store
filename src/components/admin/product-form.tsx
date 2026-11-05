"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Smartphone, Trash2 } from "lucide-react";
import { deleteProduct, saveProduct } from "@/app/admin/actions/products";
import { buttonClasses } from "@/components/ui/button";
import { PHONES_CATEGORY } from "@/config/catalog";
import {
  BRAND_SUGGESTIONS,
  PHONE_BRAND_SUGGESTIONS,
  PHONE_DETAILS,
  productFormSchema,
  slugify,
  STORAGE_TYPES,
  type ProductFormInput,
  type ProductFormValues,
} from "@/lib/admin/product-schema";
import { Notice } from "./notice";
import { inputClass, labelClass, Panel } from "./ui";
import { useAction } from "./use-action";

type Category = { id: string; name: string; slug: string };

const phoneDetailLabels = new Set<string>(PHONE_DETAILS.map((d) => d.label.toLowerCase()));

/**
 * One form for every product. When the category is Phones it switches to
 * phone fields: chipset instead of processor, no graphics or SSD/HDD, and
 * phone details (battery, cameras, network, SIM, colour). Phone details are
 * saved as specifications, so nothing changes in the database.
 */
export function ProductForm({
  productId,
  defaults,
  categories,
  canDelete,
}: {
  productId?: string;
  defaults: ProductFormInput;
  categories: Category[];
  canDelete: boolean;
}) {
  const router = useRouter();
  const save = useAction(saveProduct);
  const remove = useAction(deleteProduct);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const form = useForm<ProductFormInput, unknown, ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: defaults,
    mode: "onTouched",
  });
  const { register, handleSubmit, control, setError, setValue, getValues, formState } = form;
  const errors = formState.errors;
  const specs = useFieldArray({ control, name: "specs" });
  const [name, slug, categoryId, graphics, specValues] = useWatch({ control, name: ["name", "slug", "categoryId", "graphics", "specs"] });
  const isPhone = categories.find((c) => c.id === categoryId)?.slug === PHONES_CATEGORY;

  // Switching to Phones: add the phone-detail rows (empty until filled in) and
  // clear the SSD/HDD type. Switching away: drop phone rows left empty.
  useEffect(() => {
    const current = getValues("specs") ?? [];
    if (isPhone) {
      const have = new Set(current.map((s) => s.label.trim().toLowerCase()));
      const missing = PHONE_DETAILS.filter((d) => !have.has(d.label.toLowerCase()));
      if (missing.length) specs.append(missing.map((d) => ({ label: d.label, value: "" })), { shouldFocus: false });
      if (getValues("storageType")) setValue("storageType", "");
    } else {
      const emptyPhoneRows = current
        .map((s, i) => (phoneDetailLabels.has(s.label.trim().toLowerCase()) && !s.value.trim() ? i : -1))
        .filter((i) => i >= 0);
      if (emptyPhoneRows.length) specs.remove(emptyPhoneRows);
    }
    // Runs when the category changes; `specs` helpers are stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPhone]);

  const onSubmit = handleSubmit((values) =>
    save.run({ id: productId, values }, (r) => {
      if (!r.ok) {
        for (const [k, m] of Object.entries(r.fieldErrors ?? {})) {
          setError(k.replace(/^values\./, "") as keyof ProductFormInput, { message: m });
        }
        return;
      }
      const data = r.data as { id: string } | undefined;
      if (!productId && data) router.replace(`/admin/products/${data.id}?created=1`);
      else router.refresh();
    }),
  );

  const err = (path: string) => {
    const parts = path.split(".");
    let e: unknown = errors;
    for (const p of parts) e = (e as Record<string, unknown> | undefined)?.[p];
    return (e as { message?: string } | undefined)?.message;
  };

  const field = (path: keyof ProductFormInput, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}, hint?: string) => (
    <div>
      <label htmlFor={path} className={labelClass}>{label}</label>
      {hint ? <p id={`${path}-hint`} className="text-xs text-ink-subtle">{hint}</p> : null}
      <input
        id={path}
        {...register(path)}
        {...props}
        aria-invalid={err(path) ? true : undefined}
        aria-describedby={[hint && `${path}-hint`, err(path) && `${path}-error`].filter(Boolean).join(" ") || undefined}
        className={`${inputClass} mt-1 ${err(path) ? "border-brand-red" : ""}`}
      />
      {err(path) ? <p id={`${path}-error`} className="mt-1 text-xs text-brand-red">{err(path)}</p> : null}
    </div>
  );

  // Which spec rows are phone details (shown as fixed fields) and which are extras.
  const rowIndex = (label: string) => specs.fields.findIndex((_, i) => (specValues?.[i]?.label ?? "").trim().toLowerCase() === label.toLowerCase());
  const isDetailRow = (i: number) => isPhone && phoneDetailLabels.has((specValues?.[i]?.label ?? "").trim().toLowerCase());

  const brandList = isPhone ? PHONE_BRAND_SUGGESTIONS : BRAND_SUGGESTIONS;

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <Panel title="Basics">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <label htmlFor="categoryId" className={labelClass}>Category</label>
            <p id="categoryId-hint" className="text-xs text-ink-subtle">Choose this first. Phones get phone fields (battery, cameras, network).</p>
            <select id="categoryId" {...register("categoryId")} aria-describedby="categoryId-hint" className={`${inputClass} mt-1 md:max-w-sm`} aria-invalid={err("categoryId") ? true : undefined}>
              <option value="">Choose…</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            {err("categoryId") ? <p className="mt-1 text-xs text-brand-red">{err("categoryId")}</p> : null}
          </div>
          <div className="md:col-span-2">
            {field("name", isPhone ? "Phone name" : "Product name", { placeholder: isPhone ? "e.g. Samsung Galaxy A55 5G" : "e.g. HP EliteBook 840 G6" })}
          </div>
          <div>
            <label htmlFor="brand" className={labelClass}>Brand</label>
            <input id="brand" list="brand-list" {...register("brand")} aria-invalid={err("brand") ? true : undefined} placeholder={isPhone ? "e.g. Samsung" : "e.g. HP"} className={`${inputClass} mt-1`} />
            <datalist id="brand-list">{brandList.map((b) => <option key={b} value={b} />)}</datalist>
            {err("brand") ? <p className="mt-1 text-xs text-brand-red">{err("brand")}</p> : null}
          </div>
          {field("model", "Model (optional)", { placeholder: isPhone ? "e.g. Galaxy A55" : "e.g. EliteBook 840 G6" })}
          <div>
            <label htmlFor="condition" className={labelClass}>Condition</label>
            <select id="condition" {...register("condition")} className={`${inputClass} mt-1`}>
              <option value="">Not shown</option>
              <option value="brand_new">Brand new</option>
              <option value="ex_uk">Ex-UK</option>
              <option value="refurbished">Refurbished</option>
            </select>
          </div>
          {field("warranty", "Warranty (shown to customers)", { placeholder: isPhone ? "e.g. 12 months warranty" : "e.g. 6 months shop warranty" })}
          {field("slug", "Web address", { placeholder: slugify(name ?? "") || "made from the name" }, `coral…/product/${slug || slugify(name ?? "") || "…"}`)}
          <div className="md:col-span-2">
            <label htmlFor="description" className={labelClass}>Description (optional)</label>
            <textarea id="description" rows={4} {...register("description")} className={`${inputClass} mt-1 h-auto py-2`} />
            {err("description") ? <p className="mt-1 text-xs text-brand-red">{err("description")}</p> : null}
          </div>
        </div>
      </Panel>

      <Panel title="Price">
        <div className="grid gap-4 md:grid-cols-2">
          {field("priceKes", "Price (KES)", { inputMode: "numeric", placeholder: isPhone ? "e.g. 18500" : "e.g. 42000" })}
          {field("compareAtPriceKes", "Previous price (optional)", { inputMode: "numeric" }, "Shown struck through, with the saving. Must be higher than the price.")}
        </div>
      </Panel>

      {isPhone ? (
        <Panel title="Phone specifications">
          <p className="-mt-1 mb-4 flex items-center gap-1.5 text-xs text-ink-subtle">
            <Smartphone className="size-3.5" aria-hidden="true" /> Fill in what you know. Empty fields aren&apos;t shown to customers.
          </p>
          <div className="grid gap-4 md:grid-cols-3">
            {field("ramGb", "RAM (GB)", { inputMode: "numeric", placeholder: "e.g. 8" }, "Customers filter by this.")}
            {field("storageGb", "Storage (GB)", { inputMode: "numeric", placeholder: "e.g. 128" }, "Customers filter by this. 1 TB = 1024.")}
            {field("processor", "Chipset (optional)", { placeholder: "e.g. Snapdragon 8 Gen 2, Helio G99, A16 Bionic" })}
            {field("display", "Display", { placeholder: 'e.g. 6.6" AMOLED, 120 Hz' })}
            {field("operatingSystem", "Operating system", { placeholder: "e.g. Android 14 or iOS 17" })}
            {PHONE_DETAILS.map((d) => {
              const i = rowIndex(d.label);
              if (i < 0) return null;
              const id = `phone-${d.label.toLowerCase().replace(/\s+/g, "-")}`;
              return (
                <div key={d.label}>
                  <label htmlFor={id} className={labelClass}>{d.label}</label>
                  {"options" in d ? (
                    <select id={id} {...register(`specs.${i}.value`)} className={`${inputClass} mt-1`}>
                      <option value="">Not shown</option>
                      {d.options.map((o) => <option key={o} value={o}>{o}</option>)}
                    </select>
                  ) : (
                    <input id={id} {...register(`specs.${i}.value`)} placeholder={d.placeholder} className={`${inputClass} mt-1`} />
                  )}
                  {err(`specs.${i}.value`) ? <p className="mt-1 text-xs text-brand-red">{err(`specs.${i}.value`)}</p> : null}
                </div>
              );
            })}
            {graphics ? field("graphics", "Graphics") : null}
          </div>
          {extraSpecs()}
        </Panel>
      ) : (
        <Panel title="Specifications">
          <div className="grid gap-4 md:grid-cols-3">
            {field("processor", "Processor", { placeholder: "e.g. Intel Core i5-8365U" }, "Include “Core i5”, “Ryzen 7” etc. so the processor filter finds it.")}
            {field("ramGb", "RAM (GB)", { inputMode: "numeric", placeholder: "8" })}
            <div className="grid grid-cols-2 gap-2">
              {field("storageGb", "Storage (GB)", { inputMode: "numeric", placeholder: "256" })}
              <div>
                <label htmlFor="storageType" className={labelClass}>Type</label>
                <select id="storageType" {...register("storageType")} className={`${inputClass} mt-1`}>
                  <option value="">—</option>
                  {STORAGE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
            </div>
            {field("graphics", "Graphics", { placeholder: "e.g. Intel UHD Graphics 620" })}
            {field("display", "Display", { placeholder: 'e.g. 14" Full HD' })}
            {field("operatingSystem", "Operating system", { placeholder: "e.g. Windows 11 Pro" })}
          </div>
          {extraSpecs()}
        </Panel>
      )}

      <Panel title="Shop visibility">
        <div className="space-y-3">
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" {...register("isPublished")} className="mt-0.5 size-4 accent-brand-blue" />
            <span><strong className="text-ink">Show in shop</strong><span className="block text-ink-muted">Untick to hide it while you prepare it, or when it&apos;s no longer sold.</span></span>
          </label>
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" {...register("isFeatured")} className="mt-0.5 size-4 accent-brand-blue" />
            <span><strong className="text-ink">Feature on the homepage</strong><span className="block text-ink-muted">Featured products also come first under “Featured” sorting.</span></span>
          </label>
          <div className="max-w-48">{field("featuredRank", "Featured order", { inputMode: "numeric" }, "Lower numbers show first.")}</div>
          {!productId ? (
            <div className="max-w-48">{field("initialStock", "Opening stock", { inputMode: "numeric", placeholder: "0" }, "Recorded in the stock history.")}</div>
          ) : null}
        </div>
      </Panel>

      <div className="sticky bottom-0 -mx-4 flex flex-wrap items-center gap-3 border-t border-line bg-mist/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <button type="submit" disabled={save.pending} className={buttonClasses("primary", "lg")}>
          {save.pending ? "Saving…" : productId ? "Save changes" : isPhone ? "Create phone" : "Create product"}
        </button>
        {Object.keys(errors).length ? <span className="text-sm text-brand-red">Fix the highlighted fields.</span> : null}
        <div className="min-w-0 flex-1"><Notice result={save.result} /></div>
      </div>

      {productId && canDelete ? (
        <Panel title="Delete product">
          {confirmDelete ? (
            <div className="space-y-2">
              <p className="text-sm">Delete this product permanently? Products with stock or order history can only be hidden.</p>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={remove.pending}
                  onClick={() => remove.run({ id: productId }, (r) => r.ok && router.replace("/admin/products?deleted=1"))}
                  className={buttonClasses("secondary", "md", "!border-brand-red !text-brand-red")}
                >
                  Yes, delete
                </button>
                <button type="button" onClick={() => setConfirmDelete(false)} className={buttonClasses("secondary", "md")}>Go back</button>
              </div>
            </div>
          ) : (
            <button type="button" onClick={() => setConfirmDelete(true)} className="text-sm font-medium text-brand-red underline">
              Delete this product
            </button>
          )}
          <div className="mt-2"><Notice result={remove.result} /></div>
        </Panel>
      ) : null}
    </form>
  );

  /**
   * Free-form label + value rows (phone details are shown above instead).
   * Called as a function, not used as <Component/>, so React keeps the same
   * inputs between renders and typing doesn't lose focus.
   */
  function extraSpecs() {
    return (
      <>
        <h3 className="mt-6 text-sm font-semibold text-brand-navy">Extra specifications</h3>
        <p className="text-xs text-ink-subtle">
          {isPhone ? "Anything else worth knowing: charging speed, water resistance, what's in the box…" : "Anything else worth knowing: battery, ports, weight, keyboard, wattage…"}
        </p>
        <ul className="mt-3 space-y-2">
          {specs.fields.map((f, i) =>
            isDetailRow(i) ? null : (
              <li key={f.id} className="flex items-start gap-2">
                <div className="w-2/5">
                  <label htmlFor={`spec-l-${i}`} className="sr-only">Label</label>
                  <input id={`spec-l-${i}`} {...register(`specs.${i}.label`)} placeholder={isPhone ? "Label, e.g. Charging" : "Label, e.g. Battery"} className={inputClass} />
                  {err(`specs.${i}.label`) ? <p className="mt-1 text-xs text-brand-red">{err(`specs.${i}.label`)}</p> : null}
                </div>
                <div className="flex-1">
                  <label htmlFor={`spec-v-${i}`} className="sr-only">Value</label>
                  <input id={`spec-v-${i}`} {...register(`specs.${i}.value`)} placeholder={isPhone ? "Value, e.g. 25 W fast charging" : "Value, e.g. About 6 hours"} className={inputClass} />
                  {err(`specs.${i}.value`) ? <p className="mt-1 text-xs text-brand-red">{err(`specs.${i}.value`)}</p> : null}
                </div>
                <button type="button" onClick={() => specs.remove(i)} aria-label={`Remove specification ${i + 1}`} className="flex size-10 shrink-0 items-center justify-center rounded-lg text-ink-subtle hover:bg-mist hover:text-brand-red">
                  <Trash2 className="size-4" aria-hidden="true" />
                </button>
              </li>
            ),
          )}
        </ul>
        {specs.fields.length < 20 ? (
          <button type="button" onClick={() => specs.append({ label: "", value: "" })} className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-blue hover:underline">
            <Plus className="size-4" aria-hidden="true" /> Add a specification
          </button>
        ) : null}
      </>
    );
  }
}
