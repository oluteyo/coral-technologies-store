import "server-only";

import { createHash } from "node:crypto";

/**
 * Cloudinary uploads for the admin dashboard.
 *
 * Photos go straight from the admin's browser to Cloudinary (fast, and
 * large files never pass through our server), but only with a short-lived
 * signature that this server creates for a signed-in admin. The API secret
 * never leaves the server.
 *
 * After an upload, the server asks Cloudinary itself for the photo's
 * details instead of trusting what the browser reports.
 */
export const PRODUCT_FOLDER = "coral/products";
/** Homepage hero and banner photos (Admin → Website). */
export const BANNER_FOLDER = "coral/banners";
export const ALLOWED_FORMATS = "jpg,jpeg,png,webp,avif";
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // Cloudinary free plan limit

type Credentials = { cloud: string; key: string; secret: string };

function credentials(): Credentials | null {
  const cloud = process.env.CLOUDINARY_CLOUD_NAME;
  const key = process.env.CLOUDINARY_API_KEY;
  const secret = process.env.CLOUDINARY_API_SECRET;
  return cloud && key && secret ? { cloud, key, secret } : null;
}

export function uploadsConfigured(): boolean {
  return credentials() !== null;
}

/** Cloudinary's signature: SHA-1 of the sorted parameters plus the secret. */
function sign(params: Record<string, string | number>, secret: string) {
  const toSign = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  return createHash("sha1").update(toSign + secret).digest("hex");
}

export type UploadSignature = {
  url: string;
  fields: Record<string, string>;
};

export function signProductUpload(folder: typeof PRODUCT_FOLDER | typeof BANNER_FOLDER = PRODUCT_FOLDER): UploadSignature | null {
  const c = credentials();
  if (!c) return null;
  const params = {
    allowed_formats: ALLOWED_FORMATS,
    folder,
    timestamp: Math.floor(Date.now() / 1000),
  };
  return {
    url: `https://api.cloudinary.com/v1_1/${c.cloud}/image/upload`,
    fields: {
      ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])),
      api_key: c.key,
      signature: sign(params, c.secret),
    },
  };
}

export type UploadedImage = { publicId: string; width: number; height: number; format: string; bytes: number };

/** Fetches an uploaded photo's details from Cloudinary (server to server). */
export async function getUploadedImage(publicId: string, folder: typeof PRODUCT_FOLDER | typeof BANNER_FOLDER = PRODUCT_FOLDER): Promise<UploadedImage | null> {
  const c = credentials();
  if (!c || !publicId.startsWith(`${folder}/`) || !/^[\w/-]{1,200}$/.test(publicId)) return null;
  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${c.cloud}/resources/image/upload/${publicId.split("/").map(encodeURIComponent).join("/")}`,
    { headers: { Authorization: `Basic ${Buffer.from(`${c.key}:${c.secret}`).toString("base64")}` }, cache: "no-store" },
  );
  if (!res.ok) return null;
  const r = (await res.json()) as { public_id: string; width: number; height: number; format: string; bytes: number };
  return { publicId: r.public_id, width: r.width, height: r.height, format: r.format, bytes: r.bytes };
}

/** Deletes a photo from Cloudinary. Failures are logged, not fatal. */
export async function deleteUploadedImage(publicId: string): Promise<void> {
  const c = credentials();
  if (!c || !publicId.startsWith(`${PRODUCT_FOLDER}/`)) return;
  const params = { public_id: publicId, timestamp: Math.floor(Date.now() / 1000) };
  const body = new URLSearchParams({
    ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])),
    api_key: c.key,
    signature: sign(params, c.secret),
  });
  const res = await fetch(`https://api.cloudinary.com/v1_1/${c.cloud}/image/destroy`, { method: "POST", body }).catch(() => null);
  if (!res?.ok) console.error("[cloudinary] delete failed", res?.status);
}
