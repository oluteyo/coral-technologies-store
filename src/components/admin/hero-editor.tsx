"use client";

import { useRef, useState } from "react";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { getHeroUploadSignature, saveHero } from "@/app/admin/actions/catalog-settings";
import { ProductImage } from "@/components/catalog/product-image";
import { buttonClasses } from "@/components/ui/button";
import { Notice } from "./notice";
import { inputClass, labelClass } from "./ui";
import { useAction } from "./use-action";

export type HeroValues = {
  heroTitle: string | null;
  heroText: string | null;
  heroPrimaryLabel: string | null;
  heroPrimaryHref: string | null;
  heroSecondaryLabel: string | null;
  heroSecondaryHref: string | null;
  heroImagePublicId: string | null;
  heroImageAlt: string | null;
};

const ACCEPT = "image/jpeg,image/png,image/webp,image/avif";

/**
 * Homepage banner: headline, text, the two buttons and a photo. Empty
 * fields fall back to the standard wording. The photo is uploaded straight
 * to Cloudinary with a signature from the server, which then checks it.
 */
export function HeroEditor({ hero, baseUrl, uploadsReady }: { hero: HeroValues; baseUrl: string | null; uploadsReady: boolean }) {
  const { run, pending, result } = useAction(saveHero);
  const [publicId, setPublicId] = useState(hero.heroImagePublicId ?? "");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const errors = result && !result.ok ? (result.fieldErrors ?? {}) : {};

  async function upload(f: File) {
    setUploadError(null);
    if (!ACCEPT.split(",").includes(f.type)) return setUploadError("Use a JPG, PNG, WebP or AVIF photo.");
    setUploading(true);
    try {
      const sig = await getHeroUploadSignature({});
      if (!sig.ok || !sig.data) return setUploadError(sig.ok ? "Upload failed." : (sig.message ?? "Upload failed."));
      const data = sig.data as { url: string; fields: Record<string, string>; maxBytes: number };
      if (f.size > data.maxBytes) return setUploadError("That photo is larger than 10 MB. Resize it and try again.");
      const body = new FormData();
      for (const [k, v] of Object.entries(data.fields)) body.append(k, v);
      body.append("file", f);
      const res = await fetch(data.url, { method: "POST", body }).catch(() => null);
      const json = res ? ((await res.json().catch(() => null)) as { public_id?: string } | null) : null;
      if (!res?.ok || !json?.public_id) return setUploadError("The upload didn't finish. Try again.");
      setPublicId(json.public_id);
    } finally {
      setUploading(false);
    }
  }

  const text = (name: keyof HeroValues, label: string, placeholder: string, hint?: string) => (
    <div>
      <label htmlFor={`hero-${name}`} className={labelClass}>
        {label}
      </label>
      {hint ? <p className="text-xs text-ink-subtle">{hint}</p> : null}
      <input id={`hero-${name}`} name={name} defaultValue={hero[name] ?? ""} placeholder={placeholder} className={`${inputClass} mt-1`} aria-invalid={errors[name] ? true : undefined} />
      {errors[name] ? <p className="mt-1 text-sm text-brand-red">{errors[name]}</p> : null}
    </div>
  );

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run({ ...Object.fromEntries(new FormData(e.currentTarget)), heroImagePublicId: publicId });
      }}
      className="grid gap-4 md:grid-cols-2"
    >
      <div className="md:col-span-2">{text("heroTitle", "Headline", "Great Tech. Better Value.")}</div>
      <div className="md:col-span-2">{text("heroText", "Supporting text", "Discover quality laptops, smartphones and electronics at prices that make sense.")}</div>
      {text("heroPrimaryLabel", "Main button text", "Explore Products")}
      {text("heroPrimaryHref", "Main button link", "/shop", "A page on this site, e.g. /laptops")}
      {text("heroSecondaryLabel", "Second button text", "Shop Latest Deals")}
      {text("heroSecondaryHref", "Second button link", "/deals")}

      <div className="md:col-span-2">
        <p className={labelClass}>Banner photo (optional)</p>
        <p className="text-xs text-ink-subtle">Without a photo, the banner shows photos of your own products. A wide photo (about 4:3) works best.</p>
        <div className="mt-2 flex flex-wrap items-center gap-4">
          {publicId && baseUrl ? (
            <span className="relative block h-28 w-40 overflow-hidden rounded-lg border border-line bg-mist">
              <ProductImage baseUrl={baseUrl} publicId={publicId} alt="Banner photo" sizes="160px" className="!object-cover" />
            </span>
          ) : null}
          <input ref={file} type="file" accept={ACCEPT} className="sr-only" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
          <button type="button" disabled={!uploadsReady || uploading} onClick={() => file.current?.click()} className={buttonClasses("secondary", "md")}>
            {uploading ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <ImagePlus className="size-4" aria-hidden="true" />}
            {publicId ? "Replace photo" : "Upload photo"}
          </button>
          {publicId ? (
            <button type="button" onClick={() => setPublicId("")} className={buttonClasses("secondary", "md")}>
              <Trash2 className="size-4" aria-hidden="true" /> Remove photo
            </button>
          ) : null}
        </div>
        {!uploadsReady ? <p className="mt-2 text-xs text-amber-800">Photo uploads aren&apos;t set up yet (Cloudinary API key missing).</p> : null}
        {uploadError ? <p className="mt-2 text-sm text-brand-red">{uploadError}</p> : null}
        <div className="mt-3">{text("heroImageAlt", "Photo description (for screen readers)", "e.g. Laptops on a desk")}</div>
      </div>

      <div className="flex items-center gap-3 md:col-span-2">
        <button type="submit" disabled={pending || uploading} className={buttonClasses("primary", "md")}>
          {pending ? "Saving…" : "Save banner"}
        </button>
      </div>
      <div className="md:col-span-2">
        <Notice result={result} />
      </div>
    </form>
  );
}
