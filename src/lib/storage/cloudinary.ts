import "server-only";

/**
 * Cloudinary image delivery. Swapping image providers later means changing
 * this file only: the rest of the app works with `ImageRef` values.
 *
 * Images are resized and converted (WebP/AVIF) by Cloudinary rather than by
 * Vercel, which keeps Vercel's free image-optimisation quota untouched.
 * The cloud name is public by design; the API key and secret (Stage 5
 * uploads) are never used here.
 */
export type ImageRef = {
  /** Base URL that ends in /image/upload, without transformations. */
  baseUrl: string;
  publicId: string;
  alt: string;
  width: number;
  height: number;
};

export function cloudinaryBaseUrl(): string | null {
  const cloud = process.env.CLOUDINARY_CLOUD_NAME;
  if (!cloud || !/^[a-z0-9_-]+$/i.test(cloud)) return null;
  return `https://res.cloudinary.com/${cloud}/image/upload`;
}

export function toImageRef(img: {
  cloudinaryPublicId: string;
  alt: string;
  width: number;
  height: number;
}): ImageRef | null {
  const baseUrl = cloudinaryBaseUrl();
  if (!baseUrl) return null;
  return {
    baseUrl,
    publicId: img.cloudinaryPublicId,
    alt: img.alt,
    width: img.width,
    height: img.height,
  };
}
