import { kindIcons } from "@/components/catalog/kind-icons";
import { ProductImage } from "@/components/catalog/product-image";
import type { DepartmentSlug } from "@/config/departments";
import type { CategoryKind } from "@/lib/catalog/kinds";
import type { ImageRef } from "@/lib/storage/cloudinary";

/** A pale tint per department, so the tiles read as a set without loud colour. */
export const deptTint: Record<DepartmentSlug, string> = {
  laptops: "bg-tint-blue",
  smartphones: "bg-tint-red",
  accessories: "bg-tint-sand",
  tvs: "bg-tint-lilac",
  monitors: "bg-tint-sky",
  desktops: "bg-tint-sage",
  "all-in-one": "bg-tint-blue",
  "sound-bars": "bg-tint-sand",
};

/**
 * The picture for a department: a real product photo from it when one has
 * been uploaded, otherwise a clean line drawing of that kind of device
 * (clearly an illustration, never a stand-in product photo).
 */
export function DeptVisual({
  image,
  kind,
  name,
  sizes,
  className = "",
  dark = false,
}: {
  image: ImageRef | null;
  kind: CategoryKind;
  name: string;
  sizes: string;
  className?: string;
  /** On a dark background the drawing is drawn in white. */
  dark?: boolean;
}) {
  if (image) {
    return (
      <ProductImage
        baseUrl={image.baseUrl}
        publicId={image.publicId}
        alt={`${name}: ${image.alt}`}
        sizes={sizes}
        kind={kind}
        className={`mix-blend-multiply ${className}`}
      />
    );
  }
  const Icon = kindIcons[kind];
  return (
    <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center">
      <Icon className={`size-[46%] ${dark ? "text-white/70" : "text-brand-navy/70"}`} strokeWidth={0.9} />
    </span>
  );
}
