"use client";

import { useState } from "react";
import { deletePromotion, savePromotion } from "@/app/admin/actions/catalog-settings";
import { buttonClasses } from "@/components/ui/button";
import { Notice } from "./notice";
import { PhotoUpload } from "./photo-upload";
import { Badge, formatDate, inputClass, labelClass } from "./ui";
import { useAction } from "./use-action";

type Promotion = {
  id: string;
  title: string;
  message: string | null;
  linkUrl: string | null;
  linkLabel: string | null;
  isActive: boolean;
  startsAt: Date | string | null;
  endsAt: Date | string | null;
  sortOrder: number;
  placement: string;
  imagePublicId: string | null;
  imageAlt: string | null;
  discountType: string | null;
  discountValue: number | null;
  scope: string;
  categoryId: string | null;
  productIds: string[];
};

type PickerCategory = { id: string; name: string };
type PickerProduct = { id: string; name: string; brand: string; categoryName: string };

type Uploads = { baseUrl: string | null; uploadsReady: boolean };
type Pickers = { categories: PickerCategory[]; products: PickerProduct[] };

/** A plain-language label for the discount badge shown with a promotion. */
function discountLabel(p: Pick<Promotion, "discountType" | "discountValue">) {
  if (!p.discountType || !p.discountValue) return null;
  return p.discountType === "percentage" ? `${p.discountValue}% off` : `KES ${p.discountValue.toLocaleString()} off`;
}

/** yyyy-mm-dd in Kenya time, for <input type="date">. */
const toInput = (d: Date | string | null, minusDay = false) => {
  if (!d) return "";
  const t = new Date(d).getTime() - (minusDay ? 86_400_000 : 0);
  return new Date(t + 3 * 3_600_000).toISOString().slice(0, 10);
};

function state(p: Promotion, now: number) {
  if (!p.isActive) return { label: "Off", tone: "neutral" as const };
  if (p.startsAt && new Date(p.startsAt).getTime() > now) return { label: "Scheduled", tone: "blue" as const };
  if (p.endsAt && new Date(p.endsAt).getTime() <= now) return { label: "Ended", tone: "neutral" as const };
  return { label: "Showing", tone: "green" as const };
}

export function PromotionsEditor({
  promotions,
  now,
  categories,
  products,
  ...uploads
}: { promotions: Promotion[]; now: number } & Pickers & Uploads) {
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const pickers = { categories, products };
  return (
    <div className="space-y-3">
      {promotions.length ? (
        <ul className="divide-y divide-line rounded-xl border border-line">
          {promotions.map((p) => {
            const s = state(p, now);
            const discount = discountLabel(p);
            const category = p.categoryId ? categories.find((c) => c.id === p.categoryId) : undefined;
            return (
              <li key={p.id} className="p-4">
                {editing === p.id ? (
                  <PromotionForm promotion={p} onDone={() => setEditing(null)} {...uploads} {...pickers} />
                ) : (
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-brand-navy">
                        {p.title} <Badge tone={s.tone}>{s.label}</Badge>{" "}
                        <Badge tone="neutral">{p.placement === "hero" ? "Banner slide" : "Promotion card"}</Badge>
                        {p.imagePublicId ? <> <Badge tone="neutral">Photo</Badge></> : null}
                        {discount ? <> <Badge tone="blue">{discount}</Badge></> : null}
                      </p>
                      {p.message ? <p className="text-sm text-ink-muted">{p.message}</p> : null}
                      <p className="text-xs text-ink-subtle">
                        {p.startsAt ? `From ${formatDate(p.startsAt)}` : "From now"}
                        {p.endsAt ? ` until ${formatDate(new Date(new Date(p.endsAt).getTime() - 86_400_000))}` : ", no end date"}
                        {p.linkUrl ? ` · button “${p.linkLabel}” → ${p.linkUrl}` : ""}
                        {p.scope === "category" && category ? ` · category: ${category.name}` : ""}
                        {p.scope === "products" ? ` · ${p.productIds.length} selected product${p.productIds.length === 1 ? "" : "s"}` : ""}
                      </p>
                    </div>
                    <button type="button" onClick={() => setEditing(p.id)} className={buttonClasses("secondary", "md")}>Edit</button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-sm text-ink-muted">No promotions. Add one to show a promotion card on the homepage, or an extra slide in the homepage banner.</p>
      )}
      {editing === "new" ? (
        <div className="rounded-xl border border-line p-4"><PromotionForm onDone={() => setEditing(null)} {...uploads} {...pickers} /></div>
      ) : (
        <button type="button" onClick={() => setEditing("new")} className={buttonClasses("primary", "md")}>Add promotion</button>
      )}
    </div>
  );
}

function PromotionForm({
  promotion,
  onDone,
  baseUrl,
  uploadsReady,
  categories,
  products,
}: { promotion?: Promotion; onDone: () => void } & Uploads & Pickers) {
  const save = useAction(savePromotion);
  const [photo, setPhoto] = useState(promotion?.imagePublicId ?? "");
  const [busy, setBusy] = useState(false);
  const [discountType, setDiscountType] = useState(promotion?.discountType ?? "none");
  const [scope, setScope] = useState(promotion?.scope ?? "site");
  const [productIds, setProductIds] = useState<string[]>(promotion?.productIds ?? []);
  const del = useAction(deletePromotion);
  const errors = save.result && !save.result.ok ? save.result.fieldErrors ?? {} : {};
  const text = (name: string, label: string, value: string | null | undefined, opts: { hint?: string; wide?: boolean; placeholder?: string; type?: string } = {}) => (
    <div className={opts.wide ? "md:col-span-2" : ""}>
      <label htmlFor={`promo-${name}`} className={labelClass}>{label}</label>
      {opts.hint ? <p className="text-xs text-ink-subtle">{opts.hint}</p> : null}
      <input id={`promo-${name}`} name={name} type={opts.type ?? "text"} defaultValue={value ?? ""} placeholder={opts.placeholder} aria-invalid={errors[name] ? true : undefined} className={`${inputClass} mt-1`} />
      {errors[name] ? <p className="mt-1 text-xs text-brand-red">{errors[name]}</p> : null}
    </div>
  );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        save.run(
          {
            id: promotion?.id,
            ...Object.fromEntries(f),
            imagePublicId: photo,
            isActive: f.get("isActive") === "on",
            productIds: scope === "products" ? productIds : [],
          },
          (r) => r.ok && onDone(),
        );
      }}
      className="grid gap-3 md:grid-cols-2"
    >
      <div className="md:col-span-2">
        <label htmlFor="promo-placement" className={labelClass}>Where it shows</label>
        <select id="promo-placement" name="placement" defaultValue={promotion?.placement ?? "strip"} className={`${inputClass} mt-1`}>
          <option value="strip">Promotion card (homepage, beside the banner and under “Current promotions”)</option>
          <option value="hero">Extra slide in the homepage banner (needs a photo)</option>
        </select>
      </div>
      {text("title", "Title", promotion?.title, { wide: true, placeholder: "e.g. Back to school: 10% off ThinkPads" })}
      {text("message", "Message (optional)", promotion?.message, { wide: true })}
      {text("linkUrl", "Link (optional)", promotion?.linkUrl, { placeholder: "/brand/lenovo", hint: "A page on this site." })}
      {text("linkLabel", "Button text", promotion?.linkLabel, { placeholder: "Shop ThinkPads" })}
      {text("startsAt", "Start date (optional)", toInput(promotion?.startsAt ?? null), { type: "date" })}
      {text("endsAt", "Last day (optional)", toInput(promotion?.endsAt ?? null, true), { type: "date" })}
      <div className="md:col-span-2">
        <p className={labelClass}>Photo (optional for a card, required for a banner slide)</p>
        <p className="text-xs text-ink-subtle">Use your own photo of the products or the shop. A wide photo (about 4:3) works best.</p>
        <div className="mt-2">
          <PhotoUpload value={photo} onChange={setPhoto} baseUrl={baseUrl} uploadsReady={uploadsReady} onBusy={setBusy} />
        </div>
        {errors.imagePublicId ? <p className="mt-1 text-xs text-brand-red">{errors.imagePublicId}</p> : null}
      </div>
      {photo ? text("imageAlt", "Photo description (for screen readers)", promotion?.imageAlt, { wide: true, placeholder: "e.g. Lenovo ThinkPads on the shop counter" }) : null}
      {text("sortOrder", "Order (lower first)", String(promotion?.sortOrder ?? 0))}
      <label className="flex items-center gap-2 self-end pb-2 text-sm">
        <input type="checkbox" name="isActive" defaultChecked={promotion?.isActive ?? true} className="size-4 accent-brand-blue" /> Switched on
      </label>

      <div className="rounded-lg border border-line p-3 md:col-span-2">
        <p className={labelClass}>Discount badge (optional)</p>
        <p className="text-xs text-ink-subtle">
          Shown as a label on the card/slide, e.g. “15% off”. This is just the label — it never changes any product&rsquo;s actual price. To genuinely
          discount a product, set its price and “earlier price” on the product&rsquo;s own edit page.
        </p>
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="promo-discountType" className={labelClass}>Type</label>
            <select
              id="promo-discountType"
              name="discountType"
              value={discountType}
              onChange={(e) => setDiscountType(e.target.value)}
              className={`${inputClass} mt-1`}
            >
              <option value="none">No discount badge</option>
              <option value="percentage">Percentage off</option>
              <option value="fixed_amount">Fixed amount off (KES)</option>
            </select>
          </div>
          {discountType !== "none" ? (
            <div>
              <label htmlFor="promo-discountValue" className={labelClass}>{discountType === "percentage" ? "Percent off" : "Amount off (KES)"}</label>
              <input
                id="promo-discountValue"
                name="discountValue"
                type="number"
                min={1}
                max={discountType === "percentage" ? 100 : 1_000_000}
                defaultValue={promotion?.discountValue ?? ""}
                aria-invalid={errors.discountValue ? true : undefined}
                className={`${inputClass} mt-1`}
              />
              {errors.discountValue ? <p className="mt-1 text-xs text-brand-red">{errors.discountValue}</p> : null}
            </div>
          ) : null}
        </div>
      </div>

      <div className="rounded-lg border border-line p-3 md:col-span-2">
        <p className={labelClass}>What this promotion is about</p>
        <p className="text-xs text-ink-subtle">Used for your own records and, for a category, shown as a label — it doesn&rsquo;t change the link above.</p>
        <select
          id="promo-scope"
          name="scope"
          value={scope}
          onChange={(e) => setScope(e.target.value)}
          className={`${inputClass} mt-2`}
        >
          <option value="site">Whole site / general</option>
          <option value="category">One category</option>
          <option value="products">Selected products</option>
        </select>

        {scope === "category" ? (
          <div className="mt-3">
            <label htmlFor="promo-categoryId" className={labelClass}>Category</label>
            <select id="promo-categoryId" name="categoryId" defaultValue={promotion?.categoryId ?? ""} aria-invalid={errors.categoryId ? true : undefined} className={`${inputClass} mt-1`}>
              <option value="" disabled>Choose a category…</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            {errors.categoryId ? <p className="mt-1 text-xs text-brand-red">{errors.categoryId}</p> : null}
          </div>
        ) : null}

        {scope === "products" ? (
          <div className="mt-3">
            <p className={labelClass}>Products ({productIds.length} selected)</p>
            <div className="mt-1 max-h-56 overflow-y-auto rounded-lg border border-line p-2">
              {products.map((prod) => (
                <label key={prod.id} className="flex items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-mist">
                  <input
                    type="checkbox"
                    checked={productIds.includes(prod.id)}
                    onChange={(e) =>
                      setProductIds((ids) => (e.target.checked ? [...ids, prod.id] : ids.filter((id) => id !== prod.id)))
                    }
                    className="size-4 accent-brand-blue"
                  />
                  <span className="min-w-0 truncate">{prod.brand} {prod.name} <span className="text-ink-subtle">· {prod.categoryName}</span></span>
                </label>
              ))}
            </div>
            {errors.productIds ? <p className="mt-1 text-xs text-brand-red">{errors.productIds}</p> : null}
          </div>
        ) : null}
      </div>
      <div className="flex flex-wrap gap-2 md:col-span-2">
        <button type="submit" disabled={save.pending || busy} className={buttonClasses("primary", "md")}>{save.pending ? "Saving…" : "Save"}</button>
        <button type="button" onClick={onDone} className={buttonClasses("secondary", "md")}>Cancel</button>
        {promotion ? (
          <button type="button" disabled={del.pending} onClick={() => del.run({ id: promotion.id }, (r) => r.ok && onDone())} className="ml-auto text-sm font-medium text-brand-red underline">
            Delete
          </button>
        ) : null}
      </div>
      <div className="space-y-2 md:col-span-2"><Notice result={save.result} /><Notice result={del.result} /></div>
    </form>
  );
}
