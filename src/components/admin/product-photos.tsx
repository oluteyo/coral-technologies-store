"use client";

import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, ImagePlus, Loader2, Trash2 } from "lucide-react";
import { attachImage, getUploadSignature, moveImage, removeImage } from "@/app/admin/actions/products";
import { ProductImage } from "@/components/catalog/product-image";
import { Notice } from "./notice";
import { useAction } from "./use-action";

type Photo = { id: string; ref: { baseUrl: string; publicId: string } | null; alt: string };

const ACCEPT = "image/jpeg,image/png,image/webp,image/avif";

/**
 * Upload, reorder and remove product photos. Files go straight from this
 * browser to Cloudinary using a signature from our server; the server
 * then checks the upload with Cloudinary before linking it.
 */
export function ProductPhotos({ productId, productName, photos, uploadsReady }: { productId: string; productName: string; photos: Photo[]; uploadsReady: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const [uploading, setUploading] = useState<string | null>(null);
  const move = useAction(moveImage);
  const remove = useAction(removeImage);

  async function upload(files: FileList) {
    setStatus(null);
    const list = [...files].slice(0, 10);
    let added = 0;
    for (const [n, file] of list.entries()) {
      setUploading(`Uploading ${n + 1} of ${list.length}…`);
      if (!ACCEPT.split(",").includes(file.type)) {
        setStatus({ ok: false, message: `${file.name}: use a JPG, PNG, WebP or AVIF photo.` });
        continue;
      }
      const sig = await getUploadSignature({ productId });
      if (!sig.ok || !sig.data) {
        setStatus({ ok: false, message: sig.ok ? "Upload failed." : sig.message });
        break;
      }
      if (file.size > sig.data.maxBytes) {
        setStatus({ ok: false, message: `${file.name} is larger than 10 MB. Resize it and try again.` });
        continue;
      }
      const body = new FormData();
      for (const [k, v] of Object.entries(sig.data.fields)) body.append(k, v);
      body.append("file", file);
      const res = await fetch(sig.data.url, { method: "POST", body }).catch(() => null);
      const json = res ? ((await res.json().catch(() => null)) as { public_id?: string; error?: { message?: string } } | null) : null;
      if (!res?.ok || !json?.public_id) {
        setStatus({ ok: false, message: uploadErrorMessage(file.name, res, json?.error?.message) });
        continue;
      }
      const saved = await attachImage({ productId, publicId: json.public_id, alt: productName });
      if (!saved.ok) {
        setStatus({ ok: false, message: saved.message });
        continue;
      }
      added++;
    }
    setUploading(null);
    if (added) setStatus({ ok: true, message: `${added} photo${added === 1 ? "" : "s"} added.` });
    if (input.current) input.current.value = "";
  }

  return (
    <div>
      {photos.length ? (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {photos.map((p, i) => (
            <li key={p.id} className="overflow-hidden rounded-lg border border-line bg-white">
              <div className="relative aspect-[4/3]">
                <ProductImage baseUrl={p.ref?.baseUrl} publicId={p.ref?.publicId} alt={p.alt} sizes="200px" className="p-2" />
                {i === 0 ? <span className="absolute top-1.5 left-1.5 rounded bg-brand-navy px-1.5 py-0.5 text-[0.7rem] font-semibold text-white">Main photo</span> : null}
              </div>
              <div className="flex justify-between border-t border-line p-1">
                <span className="flex">
                  <button type="button" disabled={i === 0 || move.pending} onClick={() => move.run({ imageId: p.id, direction: "up" })} aria-label="Move earlier" className="flex size-9 items-center justify-center rounded text-ink-muted hover:bg-mist disabled:opacity-30">
                    <ArrowUp className="size-4" aria-hidden="true" />
                  </button>
                  <button type="button" disabled={i === photos.length - 1 || move.pending} onClick={() => move.run({ imageId: p.id, direction: "down" })} aria-label="Move later" className="flex size-9 items-center justify-center rounded text-ink-muted hover:bg-mist disabled:opacity-30">
                    <ArrowDown className="size-4" aria-hidden="true" />
                  </button>
                </span>
                <button type="button" disabled={remove.pending} onClick={() => remove.run({ imageId: p.id })} aria-label="Remove photo" className="flex size-9 items-center justify-center rounded text-ink-muted hover:bg-brand-red-soft hover:text-brand-red">
                  <Trash2 className="size-4" aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-ink-muted">No photos yet. Products show a “Photo coming soon” placeholder until you add one.</p>
      )}

      <div className="mt-4">
        {uploadsReady ? (
          <>
            <input ref={input} id="photo-input" type="file" accept={ACCEPT} multiple className="sr-only" onChange={(e) => e.target.files?.length && upload(e.target.files)} disabled={Boolean(uploading)} />
            <label htmlFor="photo-input" className={`inline-flex h-11 cursor-pointer items-center gap-2 rounded-lg border border-line bg-surface px-4 text-sm font-semibold text-brand-navy hover:border-brand-blue ${uploading ? "pointer-events-none opacity-60" : ""}`}>
              {uploading ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <ImagePlus className="size-4" aria-hidden="true" />}
              {uploading ?? "Add photos"}
            </label>
            <p className="mt-1 text-xs text-ink-subtle">JPG, PNG, WebP or AVIF, up to 10 MB each. A plain, light background looks best.</p>
          </>
        ) : (
          <p className="rounded-lg bg-amber-100 px-3 py-2 text-sm text-amber-900">
            Photo uploads aren&apos;t switched on yet: the Cloudinary API key and secret still need adding in Vercel.
          </p>
        )}
      </div>
      <div className="mt-3 space-y-2">
        {status ? <Notice result={status} /> : null}
        <Notice result={move.result?.ok ? null : move.result} />
        <Notice result={remove.result} />
      </div>
    </div>
  );
}

/** Turns Cloudinary's technical replies into words staff can act on. */
function uploadErrorMessage(fileName: string, res: Response | null, detail?: string): string {
  if (!res) return `${fileName}: couldn't reach the photo service. Check the internet connection and try again.`;
  const d = detail ?? "";
  if (res.status === 401 || /signature|api key/i.test(d)) {
    return `${fileName}: photo storage didn't recognise the shop's key. The owner should check the Cloudinary settings in Vercel.`;
  }
  if (res.status === 403 || /permission|forbidden/i.test(d)) {
    return `${fileName}: photo storage refused the upload. The shop's Cloudinary API key needs the Master Admin role (Cloudinary → Settings → API Keys).`;
  }
  if (/format|file type|invalid image/i.test(d)) return `${fileName}: that file type isn't accepted. Use a JPG, PNG, WebP or AVIF photo.`;
  if (/too large|file size/i.test(d)) return `${fileName} is too large. Use a photo under 10 MB.`;
  return `${fileName}: the upload didn't go through${d ? ` (${d})` : ""}. Try again.`;
}
