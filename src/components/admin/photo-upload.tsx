"use client";

import { useRef, useState } from "react";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { getHeroUploadSignature } from "@/app/admin/actions/catalog-settings";
import { ProductImage } from "@/components/catalog/product-image";
import { buttonClasses } from "@/components/ui/button";

const ACCEPT = "image/jpeg,image/png,image/webp,image/avif";

/**
 * Pick a website photo (banner, promotion, category tile). The file goes
 * straight from the browser to Cloudinary, with a one-time signature from
 * the server; the server checks the uploaded photo again when the form is
 * saved. `value` is the Cloudinary ID ("" = no photo).
 */
export function PhotoUpload({
  value,
  onChange,
  baseUrl,
  uploadsReady,
  previewClass = "h-28 w-40",
  onBusy,
}: {
  value: string;
  onChange: (publicId: string) => void;
  baseUrl: string | null;
  uploadsReady: boolean;
  previewClass?: string;
  onBusy?: (busy: boolean) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);

  async function upload(f: File) {
    setError(null);
    if (!ACCEPT.split(",").includes(f.type)) return setError("Use a JPG, PNG, WebP or AVIF photo.");
    setUploading(true);
    onBusy?.(true);
    try {
      const sig = await getHeroUploadSignature({});
      if (!sig.ok || !sig.data) return setError(sig.ok ? "Upload failed." : (sig.message ?? "Upload failed."));
      const data = sig.data as { url: string; fields: Record<string, string>; maxBytes: number };
      if (f.size > data.maxBytes) return setError("That photo is larger than 10 MB. Resize it and try again.");
      const body = new FormData();
      for (const [k, v] of Object.entries(data.fields)) body.append(k, v);
      body.append("file", f);
      const res = await fetch(data.url, { method: "POST", body }).catch(() => null);
      const json = res ? ((await res.json().catch(() => null)) as { public_id?: string } | null) : null;
      if (!res?.ok || !json?.public_id) return setError("The upload didn't finish. Try again.");
      onChange(json.public_id);
    } finally {
      setUploading(false);
      onBusy?.(false);
      if (file.current) file.current.value = "";
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        {value && baseUrl ? (
          <span className={`relative block overflow-hidden rounded-lg border border-line bg-mist ${previewClass}`}>
            <ProductImage baseUrl={baseUrl} publicId={value} alt="Chosen photo" sizes="160px" className="!object-cover" />
          </span>
        ) : null}
        <input ref={file} type="file" accept={ACCEPT} className="sr-only" tabIndex={-1} onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
        <button type="button" disabled={!uploadsReady || uploading} onClick={() => file.current?.click()} className={buttonClasses("secondary", "md")}>
          {uploading ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <ImagePlus className="size-4" aria-hidden="true" />}
          {value ? "Replace photo" : "Upload photo"}
        </button>
        {value ? (
          <button type="button" onClick={() => onChange("")} className={buttonClasses("secondary", "md")}>
            <Trash2 className="size-4" aria-hidden="true" /> Remove
          </button>
        ) : null}
      </div>
      {!uploadsReady ? <p className="mt-2 text-xs text-amber-800">Photo uploads aren&apos;t set up yet (Cloudinary API key missing).</p> : null}
      {error ? <p className="mt-2 text-sm text-brand-red">{error}</p> : null}
    </div>
  );
}
