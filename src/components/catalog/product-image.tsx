"use client";

import Image, { type ImageLoaderProps } from "next/image";
import { Camera } from "lucide-react";

type Props = {
  baseUrl?: string;
  publicId?: string;
  alt: string;
  sizes: string;
  priority?: boolean;
  className?: string;
};

/**
 * Product photo delivered through Cloudinary, or a neutral placeholder when
 * a product has no photo yet. The loader asks Cloudinary for exactly the
 * width the browser needs, in the best format the browser supports.
 */
export function ProductImage({ baseUrl, publicId, alt, sizes, priority, className = "" }: Props) {
  if (!baseUrl || !publicId) {
    return (
      <div
        role="img"
        aria-label={`${alt} (photo coming soon)`}
        className={`flex h-full w-full flex-col items-center justify-center gap-2 bg-mist text-ink-subtle ${className}`}
      >
        <Camera className="size-10" strokeWidth={1.25} aria-hidden="true" />
        <span className="text-xs">Photo coming soon</span>
      </div>
    );
  }

  const loader = ({ width, quality }: ImageLoaderProps) =>
    `${baseUrl}/f_auto,q_${quality ?? "auto"},c_limit,w_${width}/${publicId}`;

  return (
    <Image
      loader={loader}
      src={publicId}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      className={`object-contain ${className}`}
    />
  );
}
