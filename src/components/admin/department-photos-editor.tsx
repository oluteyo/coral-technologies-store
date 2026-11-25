"use client";

import { useState } from "react";
import { saveDepartmentPhoto } from "@/app/admin/actions/catalog-settings";
import { buttonClasses } from "@/components/ui/button";
import { Notice } from "./notice";
import { PhotoUpload } from "./photo-upload";
import { inputClass, labelClass } from "./ui";
import { useAction } from "./use-action";

type Item = { slug: string; name: string; imagePublicId: string | null; imageAlt: string | null };

/**
 * One photo per shop category, for its tile under "Shop by category" on the
 * homepage and the top of its page. Without one, the tile shows a photo of
 * a product from that category.
 */
export function DepartmentPhotosEditor({ items, baseUrl, uploadsReady }: { items: Item[]; baseUrl: string | null; uploadsReady: boolean }) {
  return (
    <ul className="grid gap-4 md:grid-cols-2">
      {items.map((it) => (
        <li key={it.slug} className="rounded-xl border border-line p-4">
          <DepartmentPhoto item={it} baseUrl={baseUrl} uploadsReady={uploadsReady} />
        </li>
      ))}
    </ul>
  );
}

function DepartmentPhoto({ item, baseUrl, uploadsReady }: { item: Item; baseUrl: string | null; uploadsReady: boolean }) {
  const { run, pending, result } = useAction(saveDepartmentPhoto);
  const [photo, setPhoto] = useState(item.imagePublicId ?? "");
  const [busy, setBusy] = useState(false);
  const changed = photo !== (item.imagePublicId ?? "");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run({ slug: item.slug, imagePublicId: photo, imageAlt: new FormData(e.currentTarget).get("imageAlt") ?? "" });
      }}
      className="space-y-3"
    >
      <p className="font-semibold text-brand-navy">{item.name}</p>
      <PhotoUpload value={photo} onChange={setPhoto} baseUrl={baseUrl} uploadsReady={uploadsReady} onBusy={setBusy} previewClass="h-24 w-32" />
      {photo ? (
        <div>
          <label htmlFor={`dept-alt-${item.slug}`} className={labelClass}>
            Photo description (for screen readers)
          </label>
          <input id={`dept-alt-${item.slug}`} name="imageAlt" defaultValue={item.imageAlt ?? ""} placeholder={`e.g. ${item.name} on display at the shop`} className={`${inputClass} mt-1`} />
        </div>
      ) : null}
      <div className="flex items-center gap-3">
        <button type="submit" disabled={pending || busy || (!changed && !photo)} className={buttonClasses("primary", "md")}>
          {pending ? "Saving…" : "Save"}
        </button>
        <Notice result={result} />
      </div>
    </form>
  );
}
