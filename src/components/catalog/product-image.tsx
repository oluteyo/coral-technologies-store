"use client";

import Image, { type ImageLoaderProps } from "next/image";
import { useState } from "react";
import { Cable, Laptop, Monitor, MonitorSmartphone, Package, PcCase, Router, Smartphone, Speaker, Tablet, Tv, type LucideIcon } from "lucide-react";
import type { CategoryKind } from "@/lib/catalog/kinds";

type Props = {
  baseUrl?: string;
  publicId?: string;
  alt: string;
  sizes: string;
  priority?: boolean;
  className?: string;
  /** Picks the placeholder drawing: a laptop, phone, tablet… */
  kind?: CategoryKind;
  /** Smaller placeholder (thumbnails). */
  compact?: boolean;
};

const icons: Record<CategoryKind, LucideIcon> = {
  laptop: Laptop,
  phone: Smartphone,
  tablet: Tablet,
  desktop: PcCase,
  aio: MonitorSmartphone,
  monitor: Monitor,
  tv: Tv,
  audio: Speaker,
  accessory: Cable,
  networking: Router,
  other: Package,
};

/**
 * Shown when a product has no photo yet, or its photo can't be loaded.
 * It's clearly a placeholder (never a stand-in product photo), drawn in the
 * shop's colours with an icon for the kind of product.
 */
export function ProductPlaceholder({ alt, kind = "other", compact = false, className = "" }: Pick<Props, "alt" | "kind" | "compact" | "className">) {
  const Icon = icons[kind] ?? Package;
  return (
    <div
      role="img"
      aria-label={`${alt} (photo coming soon)`}
      data-placeholder={kind}
      className={`flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-b from-mist to-brand-blue-soft/40 text-brand-blue/50 ${className}`}
    >
      <Icon className={compact ? "size-6" : "size-12"} strokeWidth={1.1} aria-hidden="true" />
      {!compact ? (
        <span className="flex flex-col items-center leading-none">
          <span className="font-wider text-[0.65rem] font-extrabold tracking-[0.2em] text-brand-red/70">CORAL</span>
          <span className="mt-1 text-[0.7rem] font-medium text-ink-subtle">Photo coming soon</span>
        </span>
      ) : null}
    </div>
  );
}

/**
 * Product photo delivered through Cloudinary at exactly the width the browser
 * needs, in the best format it supports. While loading, a soft shimmer shows
 * behind it (the container's size is fixed, so nothing jumps); if the photo
 * can't be loaded, the placeholder takes its place instead of a broken icon.
 */
export function ProductImage({ baseUrl, publicId, alt, sizes, priority, className = "", kind, compact }: Props) {
  const [state, setState] = useState<"loading" | "loaded" | "error">("loading");

  if (!baseUrl || !publicId || state === "error") {
    return <ProductPlaceholder alt={alt} kind={kind} compact={compact} />;
  }

  const loader = ({ width, quality }: ImageLoaderProps) =>
    `${baseUrl}/f_auto,q_${quality ?? "auto"},c_limit,w_${width}/${publicId}`;

  return (
    <>
      {/* Appears only if the photo takes a moment, so cached photos don't flash. */}
      {state === "loading" ? <span aria-hidden="true" className="skeleton-delayed absolute inset-0 animate-pulse bg-mist" /> : null}
      <Image
        loader={loader}
        src={publicId}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        onLoad={() => setState("loaded")}
        onError={() => setState("error")}
        // Always visible (even before the page's script runs); the shimmer sits behind it.
        className={`object-contain ${className}`}
      />
    </>
  );
}
