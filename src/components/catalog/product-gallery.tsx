"use client";

import { useState } from "react";
import { ProductImage } from "./product-image";

type GalleryImage = { baseUrl: string; publicId: string; alt: string };

/** Main photo plus a row of thumbnails to switch between them. */
export function ProductGallery({ images, name }: { images: GalleryImage[]; name: string }) {
  const [active, setActive] = useState(0);
  const current = images[active];

  return (
    <div>
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-line bg-white">
        <ProductImage
          baseUrl={current?.baseUrl}
          publicId={current?.publicId}
          alt={current?.alt ?? name}
          sizes="(min-width: 1024px) 50vw, 100vw"
          priority
          className="p-4"
        />
      </div>

      {images.length > 1 ? (
        <ul className="mt-3 grid grid-cols-5 gap-2" aria-label="Product photos">
          {images.map((img, i) => (
            <li key={img.publicId}>
              <button
                type="button"
                onClick={() => setActive(i)}
                aria-label={`Show photo ${i + 1} of ${images.length}`}
                aria-current={i === active}
                className={`relative block aspect-square w-full overflow-hidden rounded-lg border bg-white ${
                  i === active ? "border-brand-blue ring-2 ring-brand-blue/30" : "border-line hover:border-brand-blue"
                }`}
              >
                <ProductImage baseUrl={img.baseUrl} publicId={img.publicId} alt="" sizes="96px" className="p-1" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
