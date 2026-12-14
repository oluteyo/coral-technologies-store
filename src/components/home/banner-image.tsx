"use client";

import Image, { type ImageLoaderProps } from "next/image";

/**
 * A full-bleed Cloudinary banner photo for a hero slide. This has to be its
 * own client component (not a plain function inside hero.tsx, a server
 * file): Hero builds its `slides` array and hands it to HeroCarousel, which
 * is a client component, so every slide's whole element tree gets
 * serialised across that boundary. A loader function defined inline in a
 * server file can't survive that — "use client" here means only a
 * reference to this module crosses over, the same way ProductImage does it.
 */
export function BannerImage({ base, publicId, alt, priority = false }: { base: string; publicId: string; alt: string; priority?: boolean }) {
  return (
    <Image
      loader={({ width, quality }: ImageLoaderProps) => `${base}/f_auto,q_${quality ?? "auto"},c_fill,g_auto,w_${width},ar_16:7/${publicId}`}
      src={publicId}
      alt={alt}
      fill
      priority={priority}
      sizes="100vw"
      className="object-cover"
    />
  );
}
