"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Check, Eye, ShieldCheck, ShoppingBag, X } from "lucide-react";
import { cart } from "@/lib/cart/store";
import type { CardSpec } from "@/lib/catalog/card-specs";
import type { CategoryKind } from "@/lib/catalog/kinds";
import type { ImageRef } from "@/lib/storage/cloudinary";
import { ProductImage } from "./product-image";

export type QuickViewData = {
  id: string;
  slug: string;
  name: string;
  brand: string;
  model: string | null;
  kind: CategoryKind;
  image: ImageRef | null;
  specs: CardSpec[];
  condition: string | null;
  warranty: string | null;
  price: string;
  compareAt: string | null;
  availability: string;
  stock: number;
};

/**
 * "Quick view" on product cards (large screens): the key details, price,
 * stock and Add to cart in a dialog, without leaving the page.
 */
export function QuickView({ product }: { product: QuickViewData }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [added, setAdded] = useState(false);
  // The contents are only built once the dialog is opened, so a page of cards stays light.
  const [open, setOpen] = useState(false);
  const max = Math.min(10, product.stock);

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setAdded(false);
          setOpen(true);
          // showModal runs after React has rendered the contents.
          requestAnimationFrame(() => ref.current?.showModal());
        }}
        className="absolute inset-x-3 bottom-3 z-10 hidden h-10 translate-y-2 items-center justify-center gap-1.5 rounded-full bg-white text-sm font-semibold text-ink opacity-0 shadow transition-all group-hover:translate-y-0 group-hover:opacity-100 focus-visible:translate-y-0 focus-visible:opacity-100 lg:flex"
        aria-label={`Quick view: ${product.name}`}
      >
        <Eye className="size-4" aria-hidden="true" /> Quick view
      </button>
      <dialog
        ref={ref}
        aria-label={product.name}
        onClose={() => setOpen(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
        className="m-auto w-[min(56rem,94vw)] max-w-none rounded-lg bg-surface p-0 text-ink backdrop:bg-ink-fixed/50"
      >
        {open ? (
          <div className="grid md:grid-cols-2">
            <div className="relative aspect-square bg-tile">
              <ProductImage
                baseUrl={product.image?.baseUrl}
                publicId={product.image?.publicId}
                alt={product.image?.alt ?? product.name}
                sizes="450px"
                kind={product.kind}
                className="p-10 mix-blend-multiply"
              />
            </div>
            <div className="flex flex-col p-6 sm:p-8">
              <button
                type="button"
                onClick={() => ref.current?.close()}
                className="ml-auto flex size-9 items-center justify-center rounded-full hover:bg-mist"
                aria-label="Close quick view"
              >
                <X className="size-5" aria-hidden="true" />
              </button>
              <p className="text-sm text-ink-subtle">
                {product.brand}
                {product.model ? ` · ${product.model}` : ""}
              </p>
              <h2 className="mt-1 font-wider text-2xl leading-tight font-extrabold">
                {product.name}
              </h2>
              {product.condition || product.warranty ? (
                <p className="mt-3 flex flex-wrap gap-2 text-sm">
                  {product.condition ? (
                    <span className="rounded bg-mist px-2 py-0.5 font-semibold">
                      {product.condition}
                    </span>
                  ) : null}
                  {product.warranty ? (
                    <span className="flex items-center gap-1 text-ink-muted">
                      <ShieldCheck
                        className="size-4 text-brand-blue"
                        aria-hidden="true"
                      />{" "}
                      {product.warranty}
                    </span>
                  ) : null}
                </p>
              ) : null}
              {product.specs.length ? (
                <dl className="mt-4 divide-y divide-line border-y border-line text-sm">
                  {product.specs.map((s) => (
                    <div
                      key={s.key}
                      className="flex justify-between gap-4 py-2"
                    >
                      <dt className="text-ink-muted">{s.label}</dt>
                      <dd className="text-right font-medium">{s.text}</dd>
                    </div>
                  ))}
                </dl>
              ) : null}
              <p className="tabular mt-5 text-2xl font-extrabold">
                {product.price}
              </p>
              {product.compareAt ? (
                <s className="tabular text-sm text-ink-subtle">
                  {product.compareAt}
                </s>
              ) : null}
              <p className="mt-1 text-sm text-ink-muted">
                {product.availability}
              </p>
              <div className="mt-auto flex flex-col gap-2 pt-6">
                <button
                  type="button"
                  disabled={max <= 0}
                  onClick={() => {
                    cart.add(
                      { productId: product.id, slug: product.slug },
                      1,
                      max,
                    );
                    setAdded(true);
                  }}
                  className="flex h-12 items-center justify-center gap-2 rounded-full bg-brand-blue-solid font-semibold text-white hover:bg-brand-blue-hover disabled:cursor-not-allowed disabled:bg-fog disabled:text-ink-subtle"
                >
                  {added ? (
                    <Check className="size-5" aria-hidden="true" />
                  ) : (
                    <ShoppingBag className="size-5" aria-hidden="true" />
                  )}
                  {max <= 0
                    ? "Out of stock"
                    : added
                      ? "Added to cart"
                      : "Add to cart"}
                </button>
                <Link
                  href={`/product/${product.slug}`}
                  className="flex h-12 items-center justify-center rounded-full border border-ink font-semibold hover:bg-mist"
                >
                  See full details
                </Link>
              </div>
            </div>
          </div>
        ) : null}
      </dialog>
    </>
  );
}
