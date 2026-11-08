"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import type { CategoryKind } from "@/lib/catalog/kinds";
import { ProductImage, ProductPlaceholder } from "./product-image";

type GalleryImage = { baseUrl: string; publicId: string; alt: string };

/**
 * Main photo with thumbnails. Customers can switch photos by tapping a
 * thumbnail, the arrow buttons, swiping on a touch screen or using the
 * arrow keys, and open a larger view (zoom) by tapping the photo.
 * With no photos it shows the branded placeholder and nothing else.
 */
export function ProductGallery({ images, name, kind }: { images: GalleryImage[]; name: string; kind?: CategoryKind }) {
  const [active, setActive] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const touchX = useRef<number | null>(null);
  const count = images.length;
  const current = images[active];
  const go = (step: number) => setActive((i) => (i + step + count) % count);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (zoomed && !d.open) d.showModal();
    if (!zoomed && d.open) d.close();
  }, [zoomed]);

  if (count === 0) {
    return (
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-line">
        <ProductPlaceholder alt={name} kind={kind} />
      </div>
    );
  }

  const swipe = {
    onTouchStart: (e: React.TouchEvent) => (touchX.current = e.touches[0].clientX),
    onTouchEnd: (e: React.TouchEvent) => {
      if (touchX.current === null || count < 2) return;
      const dx = e.changedTouches[0].clientX - touchX.current;
      touchX.current = null;
      if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
    },
  };
  const keys = (e: React.KeyboardEvent) => {
    if (count < 2) return;
    if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
  };

  const arrows = (big: boolean) =>
    count > 1 ? (
      <>
        <button
          type="button"
          onClick={() => go(-1)}
          aria-label="Previous photo"
          className={`absolute top-1/2 left-2 flex -translate-y-1/2 items-center justify-center rounded-full border border-line bg-surface/90 text-brand-navy shadow-sm hover:border-brand-blue ${big ? "size-12" : "size-10"}`}
        >
          <ChevronLeft className="size-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => go(1)}
          aria-label="Next photo"
          className={`absolute top-1/2 right-2 flex -translate-y-1/2 items-center justify-center rounded-full border border-line bg-surface/90 text-brand-navy shadow-sm hover:border-brand-blue ${big ? "size-12" : "size-10"}`}
        >
          <ChevronRight className="size-5" aria-hidden="true" />
        </button>
      </>
    ) : null;

  return (
    <div>
      <div
        className="group relative aspect-[4/3] overflow-hidden rounded-2xl border border-line bg-white"
        role="region"
        aria-roledescription="carousel"
        aria-label={`Photos of ${name}`}
        tabIndex={0}
        onKeyDown={keys}
        {...swipe}
      >
        <button
          type="button"
          onClick={() => setZoomed(true)}
          aria-label={`Enlarge photo ${active + 1} of ${count}`}
          className="absolute inset-0 cursor-zoom-in"
        >
          <ProductImage
            key={current.publicId}
            baseUrl={current.baseUrl}
            publicId={current.publicId}
            alt={current.alt || name}
            sizes="(min-width: 1024px) 50vw, 100vw"
            priority={active === 0}
            kind={kind}
            className="p-4"
          />
        </button>
        {arrows(false)}
        <span className="pointer-events-none absolute right-2 bottom-2 flex items-center gap-1 rounded-md bg-surface/90 px-2 py-1 text-xs font-medium text-ink-muted">
          <Expand className="size-3.5" aria-hidden="true" />
          {count > 1 ? `${active + 1} / ${count}` : "Tap to enlarge"}
        </span>
      </div>

      {count > 1 ? (
        <ul className="mt-3 grid grid-cols-5 gap-2" aria-label="Product photos">
          {images.map((img, i) => (
            <li key={img.publicId}>
              <button
                type="button"
                onClick={() => setActive(i)}
                aria-label={`Show photo ${i + 1} of ${count}`}
                aria-current={i === active}
                className={`relative block aspect-square w-full overflow-hidden rounded-lg border bg-white ${
                  i === active ? "border-brand-blue ring-2 ring-brand-blue/30" : "border-line hover:border-brand-blue"
                }`}
              >
                <ProductImage baseUrl={img.baseUrl} publicId={img.publicId} alt="" sizes="96px" kind={kind} compact className="p-1" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {/* Enlarged view. A native dialog: Escape closes it and focus stays inside. */}
      <dialog
        ref={dialog}
        onClose={() => setZoomed(false)}
        onClick={(e) => e.target === e.currentTarget && setZoomed(false)}
        aria-label={`${name}, photo ${active + 1} of ${count}`}
        className="m-auto h-[min(92dvh,900px)] w-[min(96vw,1200px)] max-w-none overflow-hidden rounded-2xl bg-white p-0 backdrop:bg-brand-navy-deep/80"
      >
        {zoomed ? (
          <div className="relative h-full w-full" onKeyDown={keys} {...swipe}>
            <ProductImage
              key={`zoom-${current.publicId}`}
              baseUrl={current.baseUrl}
              publicId={current.publicId}
              alt={current.alt || name}
              sizes="96vw"
              kind={kind}
              className="p-4 sm:p-8"
            />
            {arrows(true)}
            <button
              type="button"
              onClick={() => setZoomed(false)}
              aria-label="Close enlarged photo"
              autoFocus
              className="absolute top-3 right-3 flex size-11 items-center justify-center rounded-full border border-line bg-surface text-brand-navy shadow-sm hover:border-brand-blue"
            >
              <X className="size-5" aria-hidden="true" />
            </button>
            {count > 1 ? (
              <span className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-md bg-surface/90 px-2 py-1 text-xs font-medium text-ink-muted">
                {active + 1} / {count}
              </span>
            ) : null}
          </div>
        ) : null}
      </dialog>
    </div>
  );
}
