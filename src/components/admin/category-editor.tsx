"use client";

import { useState } from "react";
import { deleteCategory, saveCategory } from "@/app/admin/actions/catalog-settings";
import { buttonClasses } from "@/components/ui/button";
import { Notice } from "./notice";
import { Badge, inputClass, labelClass } from "./ui";
import { useAction } from "./use-action";
import { categoryPath, SHOP_KINDS } from "@/config/departments";
import { CATEGORY_KINDS, type CategoryKind } from "@/lib/catalog/kinds";
import { kindLabels } from "@/lib/catalog/specs";

type Category = { id: string; slug: string; name: string; description: string | null; sortOrder: number; isActive: boolean; productCount: number; kind: CategoryKind };

export function CategoryEditor({ categories }: { categories: Category[] }) {
  const [editing, setEditing] = useState<string | "new" | null>(null);
  return (
    <div className="space-y-3">
      <ul className="divide-y divide-line rounded-xl border border-line bg-surface">
        {categories.map((c) => (
          <li key={c.id} className="p-4">
            {editing === c.id ? (
              <CategoryForm category={c} onDone={() => setEditing(null)} />
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-brand-navy">
                    {c.name} {c.isActive ? null : <Badge>Hidden</Badge>}
                  </p>
                  <p className="text-xs text-ink-subtle">{kindLabels[c.kind]} form · {categoryPath(c.kind, c.slug)} · {c.productCount} product{c.productCount === 1 ? "" : "s"} · order {c.sortOrder}</p>
                </div>
                <button type="button" onClick={() => setEditing(c.id)} className={buttonClasses("secondary", "md")}>Edit</button>
              </div>
            )}
          </li>
        ))}
      </ul>
      {editing === "new" ? (
        <div className="rounded-xl border border-line bg-surface p-4"><CategoryForm onDone={() => setEditing(null)} /></div>
      ) : (
        <button type="button" onClick={() => setEditing("new")} className={buttonClasses("primary", "md")}>Add category</button>
      )}
    </div>
  );
}

function CategoryForm({ category, onDone }: { category?: Category; onDone: () => void }) {
  const save = useAction(saveCategory);
  const del = useAction(deleteCategory);
  const errors = save.result && !save.result.ok ? save.result.fieldErrors ?? {} : {};
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        save.run(
          { id: category?.id, name: f.get("name"), slug: f.get("slug") ?? "", description: f.get("description") ?? "", sortOrder: f.get("sortOrder"), isActive: f.get("isActive") === "on", kind: f.get("kind") },
          (r) => r.ok && onDone(),
        );
      }}
      className="grid gap-3 md:grid-cols-2"
    >
      <div>
        <label htmlFor="cat-name" className={labelClass}>Name</label>
        <input id="cat-name" name="name" defaultValue={category?.name} required className={`${inputClass} mt-1`} />
        {errors.name ? <p className="mt-1 text-xs text-brand-red">{errors.name}</p> : null}
      </div>
      <div>
        <label htmlFor="cat-slug" className={labelClass}>Web address</label>
        <input id="cat-slug" name="slug" defaultValue={category?.slug} placeholder="made from the name" className={`${inputClass} mt-1`} />
        {category ? <p className="mt-1 text-xs text-amber-800">Changing this breaks old links to the category.</p> : null}
        {errors.slug ? <p className="mt-1 text-xs text-brand-red">{errors.slug}</p> : null}
      </div>
      <div className="md:col-span-2">
        <label htmlFor="cat-desc" className={labelClass}>Short description</label>
        <input id="cat-desc" name="description" defaultValue={category?.description ?? ""} maxLength={160} className={`${inputClass} mt-1`} />
      </div>
      <div className="md:col-span-2">
        <label htmlFor="cat-kind" className={labelClass}>What&apos;s in it</label>
        <p id="cat-kind-hint" className="text-xs text-ink-subtle">Decides the product form: phones get phone details, laptops get laptop details.</p>
        <select id="cat-kind" name="kind" defaultValue={category?.kind ?? ""} required aria-describedby="cat-kind-hint" className={`${inputClass} mt-1 md:max-w-sm`}>
          <option value="" disabled>Choose…</option>
          {CATEGORY_KINDS.filter((k) => SHOP_KINDS.includes(k) || k === category?.kind).map((k) => (
            <option key={k} value={k}>
              {kindLabels[k]}
              {SHOP_KINDS.includes(k) ? "" : " (no longer sold)"}
            </option>
          ))}
        </select>
        {category && category.productCount > 0 ? <p className="mt-1 text-xs text-amber-800">Changing this changes the form for its {category.productCount} product{category.productCount === 1 ? "" : "s"}; details that don&apos;t fit the new kind are dropped when each is next saved.</p> : null}
        {errors.kind ? <p className="mt-1 text-xs text-brand-red">{errors.kind}</p> : null}
      </div>
      <div>
        <label htmlFor="cat-order" className={labelClass}>Order (lower first)</label>
        <input id="cat-order" name="sortOrder" inputMode="numeric" defaultValue={category?.sortOrder ?? 50} className={`${inputClass} mt-1`} />
      </div>
      <label className="flex items-center gap-2 self-end pb-2 text-sm">
        <input type="checkbox" name="isActive" defaultChecked={category?.isActive ?? true} className="size-4 accent-brand-blue" />
        Show in shop
      </label>
      <div className="flex flex-wrap gap-2 md:col-span-2">
        <button type="submit" disabled={save.pending} className={buttonClasses("primary", "md")}>{save.pending ? "Saving…" : "Save"}</button>
        <button type="button" onClick={onDone} className={buttonClasses("secondary", "md")}>Cancel</button>
        {category && category.productCount === 0 ? (
          <button type="button" disabled={del.pending} onClick={() => del.run({ id: category.id }, (r) => r.ok && onDone())} className="ml-auto text-sm font-medium text-brand-red underline">
            Delete category
          </button>
        ) : null}
      </div>
      <div className="md:col-span-2 space-y-2"><Notice result={save.result} /><Notice result={del.result} /></div>
    </form>
  );
}
