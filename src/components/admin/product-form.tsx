"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  FormProvider,
  useController,
  useFieldArray,
  useForm,
  useFormContext,
  useWatch,
  type FieldErrors,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Sparkles, Trash2 } from "lucide-react";
import { deleteProduct, saveProduct } from "@/app/admin/actions/products";
import { buttonClasses } from "@/components/ui/button";
import { productFormSchema, slugify, type ProductFormInput, type ProductFormValues } from "@/lib/admin/product-schema";
import { CATEGORY_KINDS, type CategoryKind } from "@/lib/catalog/kinds";
import { KINDS, kindLabels, optionList, type SpecField } from "@/lib/catalog/specs";
import { Notice } from "./notice";
import { inputClass, labelClass, Panel } from "./ui";
import { useAction } from "./use-action";

type Category = { id: string; name: string; kind: CategoryKind };

const OTHER = "__other";

/** Reads a nested error message, e.g. "attributes.batteryHealth". */
function errorAt(errors: FieldErrors<ProductFormInput>, path: string): string | undefined {
  let e: unknown = errors;
  for (const p of path.split(".")) e = (e as Record<string, unknown> | undefined)?.[p];
  return (e as { message?: string } | undefined)?.message;
}

/** Where a field's value lives in the form: a product column or attributes.<key>. */
const pathOf = (f: SpecField) => (f.column ?? `attributes.${f.key}`) as "brand";

/**
 * The product form. Choosing a category picks its specification form
 * (src/lib/catalog/specs.ts): a phone never sees laptop fields and vice versa.
 * Order follows the shop's workflow: category → brand → model → details →
 * name → price and stock → save (photos come on the next screen).
 */
export function ProductForm({
  productId,
  defaults,
  categories,
  canDelete,
  copyOf,
}: {
  productId?: string;
  defaults: ProductFormInput;
  categories: Category[];
  canDelete: boolean;
  /** When adding another configuration of an existing product. */
  copyOf?: string;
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
  const err = (path: string) => errorAt(errors, path);

  const [categoryId, name, slug] = useWatch({ control, name: ["categoryId", "name", "slug"] });
  const watched = useWatch({ control }) as ProductFormInput;
  const kind: CategoryKind = categories.find((c) => c.id === categoryId)?.kind ?? "other";
  const def = KINDS[kind];

  // Keep the kind in step with the chosen category (the server checks it again).
  useEffect(() => {
    if (getValues("kind") !== kind) setValue("kind", kind, { shouldValidate: false });
  }, [kind, getValues, setValue]);

  const read = (key: string) => {
    const f = def.sections.flatMap((s) => s.fields).find((x) => x.key === key);
    const v = f?.column ? watched[f.column] : key === "brand" ? watched.brand : watched.attributes?.[key];
    return Array.isArray(v) ? v.join(", ") : String(v ?? "").trim();
  };
  const suggestion = def.suggestName(read).trim();

  const submit = handleSubmit((values) =>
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
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    // An empty name takes the suggested one, so staff can skip typing it.
    if (!getValues("name").trim() && suggestion.length >= 3) setValue("name", suggestion);
    return submit(e);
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

  const byKind = CATEGORY_KINDS.map((k) => ({ k, list: categories.filter((c) => c.kind === k) })).filter((g) => g.list.length);
  const [first, ...restSections] = def.sections;
  const brandField: SpecField = def.brands.length
    ? { key: "brand", column: "brand", label: "Brand", type: "select", options: def.brands, custom: true }
    : { key: "brand", column: "brand", label: "Brand", type: "text", placeholder: "e.g. Epson" };

  return (
    <FormProvider {...form}>
      <form onSubmit={onSubmit} noValidate className="space-y-6">
        {copyOf ? (
          <p role="status" className="rounded-lg bg-brand-blue-soft px-3 py-2 text-sm text-brand-navy">
            Copied from <strong>{copyOf}</strong>. Change the RAM, storage or colour, then give it its own price and stock.
          </p>
        ) : null}

        <Panel title="1. Category">
          <label htmlFor="categoryId" className={labelClass}>What are you adding?</label>
          <p id="categoryId-hint" className="text-xs text-ink-subtle">The form below changes to fit: a phone gets phone details, a laptop gets laptop details.</p>
          <select id="categoryId" {...register("categoryId")} aria-describedby="categoryId-hint" aria-invalid={err("categoryId") ? true : undefined} className={`${inputClass} mt-1 md:max-w-md`}>
            <option value="">Choose…</option>
            {byKind.map((g) => (
              <optgroup key={g.k} label={kindLabels[g.k]}>
                {g.list.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </optgroup>
            ))}
          </select>
          {err("categoryId") ? <p className="mt-1 text-xs text-brand-red">{err("categoryId")}</p> : null}
        </Panel>

        <Panel title={`2. Brand and ${first?.title.toLowerCase() ?? "model"}`}>
          <div className="grid gap-4 md:grid-cols-2">
            <SpecInput field={brandField} kind={kind} />
            {first?.fields.map((f) => <SpecInput key={f.key} field={f} kind={kind} />)}
          </div>
        </Panel>

        {restSections.map((section, i) => (
          <Panel key={section.title} title={`${i + 3}. ${section.title}`}>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {section.fields.map((f) => <SpecInput key={f.key} field={f} kind={kind} />)}
            </div>
          </Panel>
        ))}

        <Panel title="Extra specifications">
          <ExtraSpecs kind={kind} />
        </Panel>

        <Panel title="Name and description">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="md:col-span-2">
              {field("name", `${def.noun[0].toUpperCase()}${def.noun.slice(1)} name`, { placeholder: suggestion || def.namePlaceholder }, "Leave empty to use the suggested name.")}
              {suggestion && suggestion !== name?.trim() ? (
                <button type="button" onClick={() => setValue("name", suggestion, { shouldValidate: true })} className="mt-1.5 inline-flex items-center gap-1 text-sm font-semibold text-brand-blue hover:underline">
                  <Sparkles className="size-3.5" aria-hidden="true" /> Use “{suggestion}”
                </button>
              ) : null}
            </div>
            <div>
              <label htmlFor="condition" className={labelClass}>Condition</label>
              <select id="condition" {...register("condition")} className={`${inputClass} mt-1`}>
                <option value="">Not shown</option>
                <option value="brand_new">Brand new</option>
                <option value="ex_uk">Ex-UK</option>
                <option value="refurbished">Refurbished</option>
                <option value="used">Used</option>
              </select>
            </div>
            {field("warranty", "Warranty (shown to customers)", { placeholder: kind === "phone" ? "e.g. 12 months warranty" : "e.g. 6 months shop warranty" })}
            {field("slug", "Web address", { placeholder: slugify(name || suggestion) || "made from the name" }, `coral…/product/${slug || slugify(name || suggestion) || "…"}`)}
            <div className="md:col-span-2">
              <label htmlFor="description" className={labelClass}>Description (optional)</label>
              <textarea id="description" rows={4} {...register("description")} className={`${inputClass} mt-1 h-auto py-2`} />
              {err("description") ? <p className="mt-1 text-xs text-brand-red">{err("description")}</p> : null}
            </div>
          </div>
        </Panel>

        <Panel title="Price and stock">
          <div className="grid gap-4 md:grid-cols-3">
            {field("priceKes", "Price (KES)", { inputMode: "numeric", placeholder: kind === "phone" ? "e.g. 18500" : "e.g. 42000" })}
            {field("compareAtPriceKes", "Previous price (optional)", { inputMode: "numeric" }, "Shown struck through. Must be higher than the price.")}
            {!productId ? field("initialStock", "Opening stock", { inputMode: "numeric", placeholder: "0" }, "Recorded in the stock history.") : null}
          </div>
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
          </div>
        </Panel>

        <div className="sticky bottom-0 -mx-4 flex flex-wrap items-center gap-3 border-t border-line bg-mist/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
          <button type="submit" disabled={save.pending} className={buttonClasses("primary", "lg")}>
            {save.pending ? "Saving…" : productId ? "Save changes" : `Create ${def.noun}`}
          </button>
          {Object.keys(errors).length ? <span className="text-sm text-brand-red">Fix the highlighted fields.</span> : null}
          {!productId ? <span className="text-xs text-ink-subtle">You&apos;ll add photos on the next screen.</span> : null}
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
    </FormProvider>
  );
}

/** One specification field, drawn to suit its type. */
function SpecInput({ field: f, kind }: { field: SpecField; kind: CategoryKind }) {
  const { register, control, formState } = useFormContext<ProductFormInput>();
  const path = pathOf(f);
  const id = `f-${f.key}`;
  const error = errorAt(formState.errors, path);
  const brand = useWatch({ control, name: "brand" });
  const dependsOn = f.type === "dependent" ? f.on : f.type === "search" && !Array.isArray(f.suggestions) ? f.suggestions.on : undefined;
  const parent = useWatch({ control, name: (dependsOn === "brand" ? "brand" : `attributes.${dependsOn ?? "_"}`) as "brand" });

  // Battery health matters most for used iPhones: highlight it there.
  const important = kind === "phone" && f.key === "batteryHealth" && /^apple$/i.test(String(brand ?? "").trim());
  const hintId = f.hint ? `${id}-hint` : undefined;
  const describedBy = [hintId, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
  const cls = `${inputClass} mt-1 ${error ? "border-brand-red" : ""}`;

  let control_: React.ReactNode;
  switch (f.type) {
    case "select":
      control_ = <SelectWithOther id={id} path={path} options={optionList(f.options)} custom={Boolean(f.custom)} describedBy={describedBy} className={cls} placeholder={f.key === "brand" ? "Choose…" : "Not shown"} />;
      break;
    case "dependent": {
      const opts = f.options[String(parent ?? "")] ?? [];
      control_ = opts.length ? (
        <SelectWithOther id={id} path={path} options={optionList(opts)} custom={Boolean(f.custom)} describedBy={describedBy} className={cls} placeholder="Not shown" />
      ) : (
        <input id={id} {...register(path)} placeholder={`Choose the ${f.on === "processorBrand" ? "processor brand" : "brand"} first, or type it`} aria-describedby={describedBy} className={cls} />
      );
      break;
    }
    case "search": {
      const list = Array.isArray(f.suggestions)
        ? f.suggestions
        : f.suggestions.map[String(parent ?? "").trim()] ??
          Object.entries(f.suggestions.map).find(([k]) => k.toLowerCase() === String(parent ?? "").trim().toLowerCase())?.[1] ??
          [];
      control_ = (
        <>
          <input id={id} list={`${id}-list`} autoComplete="off" {...register(path)} placeholder={f.placeholder} aria-describedby={describedBy} className={cls} />
          <datalist id={`${id}-list`}>{list.map((s) => <option key={s} value={s} />)}</datalist>
        </>
      );
      break;
    }
    case "number":
      control_ = (
        <div className="relative">
          <input id={id} inputMode="numeric" {...register(path)} placeholder={f.placeholder} aria-describedby={describedBy} className={`${cls} ${f.unit ? "pr-14" : ""}`} />
          {f.unit ? <span className="pointer-events-none absolute right-3 top-1/2 mt-0.5 -translate-y-1/2 text-sm text-ink-subtle">{f.unit}</span> : null}
        </div>
      );
      break;
    case "yesno":
      control_ = (
        <select id={id} {...register(path)} aria-describedby={describedBy} className={cls}>
          <option value="">Not stated</option>
          <option value="true">Yes</option>
          <option value="false">No</option>
        </select>
      );
      break;
    case "multi":
      control_ = <MultiCheck id={id} path={path} options={f.options} />;
      break;
    default:
      control_ = <input id={id} {...register(path)} placeholder={f.placeholder} aria-describedby={describedBy} className={cls} />;
  }

  return (
    <div className={`${f.wide ? "sm:col-span-2" : ""} ${important ? "rounded-lg border border-amber-300 bg-amber-50 p-2" : ""}`}>
      {f.type === "multi" ? (
        <p id={id} className={labelClass}>{f.label}</p>
      ) : (
        <label htmlFor={id} className={labelClass}>
          {f.label} {important ? <span className="ml-1 rounded bg-amber-200 px-1.5 py-0.5 text-[11px] font-semibold text-amber-900">Important for used iPhones</span> : null}
        </label>
      )}
      {f.hint ? <p id={hintId} className="text-xs text-ink-subtle">{f.hint}</p> : null}
      {control_}
      {error ? <p id={`${id}-error`} className="mt-1 text-xs text-brand-red">{error}</p> : null}
    </div>
  );
}

/** Dropdown with an optional "Other…" that reveals a text box for an uncommon value. */
function SelectWithOther({
  id,
  path,
  options,
  custom,
  describedBy,
  className,
  placeholder,
}: {
  id: string;
  path: "brand";
  options: { value: string; label: string }[];
  custom: boolean;
  describedBy?: string;
  className: string;
  placeholder: string;
}) {
  const { control } = useFormContext<ProductFormInput>();
  const {
    field: { value: raw, onChange, onBlur, name, ref },
  } = useController({ control, name: path });
  const value = String(raw ?? "");
  const known = value === "" || options.some((o) => o.value === value);
  // "Other…" shows when picked, or when the saved value isn't in the list.
  const [chosenOther, setChosenOther] = useState(false);
  const otherMode = custom && (chosenOther || !known);

  return (
    <>
      <select
        id={id}
        name={name}
        ref={ref}
        value={otherMode ? OTHER : value}
        onBlur={onBlur}
        aria-describedby={describedBy}
        onChange={(e) => {
          const picked = e.target.value;
          setChosenOther(picked === OTHER);
          onChange(picked === OTHER ? "" : picked);
        }}
        className={className}
      >
        <option value="">{placeholder}</option>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        {custom ? <option value={OTHER}>Other…</option> : null}
      </select>
      {otherMode ? (
        <input
          id={`${id}-other`}
          aria-label="Other value"
          // Focus the box straight after choosing "Other…" (not on page load).
          autoFocus={chosenOther}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
          placeholder="Type the value"
          className={`${className} mt-2`}
        />
      ) : null}
    </>
  );
}

function MultiCheck({ id, path, options }: { id: string; path: "brand"; options: string[] }) {
  const { control } = useFormContext<ProductFormInput>();
  const { field } = useController({ control, name: path });
  const list: string[] = Array.isArray(field.value) ? (field.value as unknown as string[]) : field.value ? [String(field.value)] : [];
  return (
    <div role="group" aria-labelledby={id} className="mt-2 flex flex-wrap gap-x-4 gap-y-2">
      {options.map((o) => (
        <label key={o} className="flex items-center gap-1.5 text-sm">
          <input
            type="checkbox"
            checked={list.includes(o)}
            onChange={(e) => field.onChange(e.target.checked ? [...list, o] : list.filter((x) => x !== o))}
            className="size-4 accent-brand-blue"
          />
          {o}
        </label>
      ))}
    </div>
  );
}

/** Free-form label + value rows for anything the form doesn't ask for. */
function ExtraSpecs({ kind }: { kind: CategoryKind }) {
  const { register, control, formState } = useFormContext<ProductFormInput>();
  const specs = useFieldArray({ control, name: "specs" });
  const examples = useMemo(
    () =>
      ({
        phone: ["Charging", "25 W fast charging"],
        laptop: ["Ports", "2 × USB-C, HDMI"],
        monitor: ["Stand", "Height adjustable"],
      })[kind as string] ?? ["Label", "Value"],
    [kind],
  );
  return (
    <>
      <p className="text-xs text-ink-subtle">Anything else worth knowing that isn&apos;t asked above.</p>
      <ul className="mt-3 space-y-2">
        {specs.fields.map((f, i) => (
          <li key={f.id} className="flex items-start gap-2">
            <div className="w-2/5">
              <label htmlFor={`spec-l-${i}`} className="sr-only">Label</label>
              <input id={`spec-l-${i}`} {...register(`specs.${i}.label`)} placeholder={`e.g. ${examples[0]}`} className={inputClass} />
              {errorAt(formState.errors, `specs.${i}.label`) ? <p className="mt-1 text-xs text-brand-red">{errorAt(formState.errors, `specs.${i}.label`)}</p> : null}
            </div>
            <div className="flex-1">
              <label htmlFor={`spec-v-${i}`} className="sr-only">Value</label>
              <input id={`spec-v-${i}`} {...register(`specs.${i}.value`)} placeholder={`e.g. ${examples[1]}`} className={inputClass} />
              {errorAt(formState.errors, `specs.${i}.value`) ? <p className="mt-1 text-xs text-brand-red">{errorAt(formState.errors, `specs.${i}.value`)}</p> : null}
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
    </>
  );
}
