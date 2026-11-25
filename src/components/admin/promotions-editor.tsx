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
};

type Uploads = { baseUrl: string | null; uploadsReady: boolean };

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

export function PromotionsEditor({ promotions, now, ...uploads }: { promotions: Promotion[]; now: number } & Uploads) {
  const [editing, setEditing] = useState<string | "new" | null>(null);
  return (
    <div className="space-y-3">
      {promotions.length ? (
        <ul className="divide-y divide-line rounded-xl border border-line">
          {promotions.map((p) => {
            const s = state(p, now);
            return (
              <li key={p.id} className="p-4">
                {editing === p.id ? (
                  <PromotionForm promotion={p} onDone={() => setEditing(null)} {...uploads} />
                ) : (
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-brand-navy">
                        {p.title} <Badge tone={s.tone}>{s.label}</Badge>{" "}
                        <Badge tone="neutral">{p.placement === "hero" ? "Banner slide" : "Promotion card"}</Badge>
                        {p.imagePublicId ? <> <Badge tone="neutral">Photo</Badge></> : null}
                      </p>
                      {p.message ? <p className="text-sm text-ink-muted">{p.message}</p> : null}
                      <p className="text-xs text-ink-subtle">
                        {p.startsAt ? `From ${formatDate(p.startsAt)}` : "From now"}
                        {p.endsAt ? ` until ${formatDate(new Date(new Date(p.endsAt).getTime() - 86_400_000))}` : ", no end date"}
                        {p.linkUrl ? ` · button “${p.linkLabel}” → ${p.linkUrl}` : ""}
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
        <div className="rounded-xl border border-line p-4"><PromotionForm onDone={() => setEditing(null)} {...uploads} /></div>
      ) : (
        <button type="button" onClick={() => setEditing("new")} className={buttonClasses("primary", "md")}>Add promotion</button>
      )}
    </div>
  );
}

function PromotionForm({ promotion, onDone, baseUrl, uploadsReady }: { promotion?: Promotion; onDone: () => void } & Uploads) {
  const save = useAction(savePromotion);
  const [photo, setPhoto] = useState(promotion?.imagePublicId ?? "");
  const [busy, setBusy] = useState(false);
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
        save.run({ id: promotion?.id, ...Object.fromEntries(f), imagePublicId: photo, isActive: f.get("isActive") === "on" }, (r) => r.ok && onDone());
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
