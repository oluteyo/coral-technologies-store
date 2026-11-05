"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2 } from "lucide-react";
import { deleteProduct, saveProduct } from "@/app/admin/actions/products";
import { buttonClasses } from "@/components/ui/button";
import {
  BRAND_SUGGESTIONS,
  productFormSchema,
  slugify,
  STORAGE_TYPES,
  type ProductFormInput,
  type ProductFormValues,
} from "@/lib/admin/product-schema";
import { Notice } from "./notice";
import { inputClass, labelClass, Panel } from "./ui";
import { useAction } from "./use-action";

type Category = { id: string; name: string };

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
  const { register, handleSubmit, control, setError, formState } = form;
  const errors = formState.errors;
  const specs = useFieldArray({ control, name: "specs" });
  const [name, slug] = useWatch({ control, name: ["name", "slug"] });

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

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <Panel title="Basics">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2">{field("name", "Product name", { placeholder: "e.g. HP EliteBook 840 G6" })}</div>
          <div>
            <label htmlFor="brand" className={labelClass}>Brand</label>
            <input id="brand" list="brand-list" {...register("brand")} aria-invalid={err("brand") ? true : undefined} className={`${inputClass} mt-1`} />
            <datalist id="brand-list">{BRAND_SUGGESTIONS.map((b) => <option key={b} value={b} />)}</datalist>
            {err("brand") ? <p className="mt-1 text-xs text-brand-red">{err("brand")}</p> : null}
          </div>
          {field("model", "Model (optional)", { placeholder: "e.g. EliteBook 840 G6" })}
          <div>
            <label htmlFor="categoryId" className={labelClass}>Category</label>
            <select id="categoryId" {...register("categoryId")} className={`${inputClass} mt-1`} aria-invalid={err("categoryId") ? true : undefined}>
              <option value="">Choose…</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            {err("categoryId") ? <p className="mt-1 text-xs text-brand-red">{err("categoryId")}</p> : null}
          </div>
          <div>
            <label htmlFor="condition" className={labelClass}>Condition</label>
            <select id="condition" {...register("condition")} className={`${inputClass} mt-1`}>
              <option value="">Not shown</option>
              <option value="brand_new">Brand new</option>
              <option value="ex_uk">Ex-UK</option>
              <option value="refurbished">Refurbished</option>
            </select>
          </div>
          {field("warranty", "Warranty (shown to customers)", { placeholder: "e.g. 6 months shop warranty" })}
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
          {field("priceKes", "Price (KES)", { inputMode: "numeric", placeholder: "e.g. 42000" })}
          {field("compareAtPriceKes", "Previous price (optional)", { inputMode: "numeric" }, "Shown struck through, with the saving. Must be higher than the price.")}
        </div>
      </Panel>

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

        <h3 className="mt-6 text-sm font-semibold text-brand-navy">Extra specifications</h3>
        <p className="text-xs text-ink-subtle">Anything else worth knowing: battery, ports, weight, keyboard, wattage…</p>
        <ul className="mt-3 space-y-2">
          {specs.fields.map((f, i) => (
            <li key={f.id} className="flex items-start gap-2">
              <div className="w-2/5">
                <label htmlFor={`spec-l-${i}`} className="sr-only">Label</label>
                <input id={`spec-l-${i}`} {...register(`specs.${i}.label`)} placeholder="Label, e.g. Battery" className={inputClass} />
                {err(`specs.${i}.label`) ? <p className="mt-1 text-xs text-brand-red">{err(`specs.${i}.label`)}</p> : null}
              </div>
              <div className="flex-1">
                <label htmlFor={`spec-v-${i}`} className="sr-only">Value</label>
                <input id={`spec-v-${i}`} {...register(`specs.${i}.value`)} placeholder="Value, e.g. About 6 hours" className={inputClass} />
                {err(`specs.${i}.value`) ? <p className="mt-1 text-xs text-brand-red">{err(`specs.${i}.value`)}</p> : null}
              </div>
              <button type="button" onClick={() => specs.remove(i)} aria-label={`Remove specification ${i + 1}`} className="flex size-10 shrink-0 items-center justify-center rounded-lg text-ink-subtle hover:bg-mist hover:text-brand-red">
                <Trash2 className="size-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
        {specs.fields.length < 20 ? (
          <button type="button" onClick={() => specs.append({ label: "", value: "" })} className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-blue hover:underline">
            <Plus className="size-4" aria-hidden="true" /> Add a specification
          </button>
        ) : null}
      </Panel>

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
          {save.pending ? "Saving…" : productId ? "Save changes" : "Create product"}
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
}
