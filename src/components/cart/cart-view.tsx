"use client";

import Link from "next/link";
import { AlertTriangle, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { ProductImage } from "@/components/catalog/product-image";
import { buttonClasses } from "@/components/ui/button";
import { cart } from "@/lib/cart/store";
import { useCartDetails, type CartRow } from "@/lib/cart/use-cart-details";
import { conditionLabel, formatKes } from "@/lib/catalog/format";
import { cardSpecs } from "@/lib/catalog/card-specs";
import { wishlist } from "@/lib/wishlist/store";

export function CartView() {
  const view = useCartDetails();

  if (view.rows.length === 0) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center py-6 text-center">
        <ShoppingBag className="size-12 text-ink-subtle" aria-hidden="true" />
        <h2 className="mt-4 font-wide text-xl font-bold text-ink">Your cart is empty</h2>
        <p className="mt-2 text-ink-muted">Browse laptops, smartphones, TVs and more.</p>
        <Link href="/shop" className={buttonClasses("primary", "lg", "mt-6")}>
          Browse products
        </Link>
      </div>
    );
  }

  if (view.status === "loading") {
    return (
      <div className="grid gap-8 lg:grid-cols-[1fr_22rem]" aria-busy="true" aria-label="Loading your cart">
        <div className="space-y-3">
          {view.rows.map((r) => (
            <div key={r.line.productId} className="h-28 animate-pulse rounded-xl bg-mist" />
          ))}
        </div>
        <div className="h-56 animate-pulse rounded-lg bg-mist" />
      </div>
    );
  }

  if (view.status === "error") {
    return (
      <div className="rounded-lg border border-line p-6">
        <p className="font-semibold text-ink">We couldn&apos;t load current prices for your cart.</p>
        <p className="mt-1 text-ink-muted">Check your connection and try again. Your cart is saved.</p>
        <button type="button" onClick={view.reload} className={buttonClasses("primary", "md", "mt-4")}>
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_22rem] lg:items-start">
      <ul className="divide-y divide-line rounded-2xl border border-line/80 bg-surface/80 shadow-card backdrop-blur" aria-label="Items in your cart">
        {view.rows.map((row) => (
          <CartItem key={row.line.productId} row={row} />
        ))}
      </ul>

      <aside className="rounded-2xl border border-line/80 bg-paper/80 p-5 shadow-card backdrop-blur lg:sticky lg:top-44">
        <h2 className="font-wide text-lg font-bold text-ink">Summary</h2>
        <dl className="tabular mt-4 space-y-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-ink-muted">
              Subtotal ({view.itemCount} item{view.itemCount === 1 ? "" : "s"})
            </dt>
            <dd className="font-semibold text-ink">{formatKes(view.subtotalKes)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-ink-muted">Delivery</dt>
            <dd className="text-right text-ink">
              {view.deliveryFeeKes > 0 ? `${formatKes(view.deliveryFeeKes)}, or free store pickup` : "Free store pickup, or delivery confirmed on WhatsApp"}
            </dd>
          </div>
        </dl>
        <div className="mt-3 flex justify-between border-t border-line pt-3 text-base">
          <span className="font-bold text-ink">Total before delivery</span>
          <span className="tabular font-extrabold text-ink">{formatKes(view.subtotalKes)}</span>
        </div>
        <p className="mt-2 text-xs text-ink-muted">You choose store pickup or delivery at checkout. Prices and stock are checked again when you order.</p>

        {view.hasIssues ? (
          <p role="alert" className="mt-4 flex gap-2 rounded-lg bg-amber-100 p-3 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-300">
            <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
            Fix the highlighted items to continue.
          </p>
        ) : null}

        {view.hasIssues || view.itemCount === 0 ? (
          <span
            aria-disabled="true"
            className={buttonClasses("primary", "lg", "mt-5 w-full cursor-not-allowed opacity-50")}
          >
            Proceed to checkout
          </span>
        ) : (
          <Link href="/checkout" className={buttonClasses("primary", "lg", "mt-5 w-full")}>
            Proceed to checkout
          </Link>
        )}
        <Link href="/shop" className="mt-3 block text-center text-sm font-semibold text-brand-blue hover:underline">
          Continue shopping
        </Link>
      </aside>
    </div>
  );
}

function CartItem({ row }: { row: CartRow }) {
  const { line, product, issue } = row;
  const max = product ? Math.min(10, product.stockQuantity) : 0;

  return (
    <li className={`flex gap-3 p-3 sm:gap-4 sm:p-4 ${issue ? "bg-amber-50 dark:bg-amber-950/40" : ""}`}>
      <Link
        href={`/product/${line.slug}`}
        className="relative size-20 shrink-0 overflow-hidden rounded-xl border border-line bg-tile sm:size-24"
        tabIndex={-1}
        aria-hidden="true"
      >
        <ProductImage
          baseUrl={product?.image?.baseUrl}
          publicId={product?.image?.publicId}
          alt=""
          sizes="96px"
          kind={product?.category.kind}
          compact
          className="p-1.5"
        />
      </Link>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            {product ? (
              <>
                <p className="text-xs text-ink-subtle">
                  {product.brand}{conditionLabel(product.condition) ? ` · ${conditionLabel(product.condition)}` : ""}
                  {product.isSample ? " · Sample listing" : ""}
                </p>
                <Link href={`/product/${product.slug}`} className="font-semibold text-ink hover:underline">
                  {product.name}
                </Link>
                {cardSpecs(product).length ? (
                  <p className="mt-0.5 text-xs text-ink-muted">{cardSpecs(product).slice(0, 3).map((x) => x.text).join(" · ")}</p>
                ) : null}
              </>
            ) : (
              <p className="font-semibold text-ink-muted">Item no longer available</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              if (!wishlist.has(line.productId)) wishlist.toggle(line.productId);
              cart.remove(line.productId);
            }}
            className="hidden h-9 shrink-0 items-center rounded-full px-3 text-xs font-semibold text-brand-blue hover:bg-mist sm:flex"
          >
            Save for later
          </button>
          <button
            type="button"
            onClick={() => cart.remove(line.productId)}
            className="flex size-9 shrink-0 items-center justify-center rounded-lg text-ink-subtle hover:bg-mist hover:text-brand-red"
            aria-label={`Remove ${product?.name ?? "item"} from cart`}
          >
            <Trash2 className="size-4" aria-hidden="true" />
          </button>
        </div>

        {issue === "unavailable" ? (
          <p className="mt-1 text-sm text-amber-900 dark:text-amber-400">This item has been removed from sale. Remove it to continue.</p>
        ) : issue === "sold_out" ? (
          <p className="mt-1 text-sm text-amber-900 dark:text-amber-400">Sold out. Remove it to continue.</p>
        ) : null}

        {product && issue !== "sold_out" ? (
          <div className="mt-auto flex flex-wrap items-end justify-between gap-2 pt-2">
            <div className="flex items-center rounded-full border border-line bg-surface" role="group" aria-label={`Quantity of ${product.name}`}>
              <button
                type="button"
                onClick={() => cart.setQuantity(line.productId, line.quantity - 1)}
                disabled={line.quantity <= 1}
                className="flex size-9 items-center justify-center disabled:opacity-40"
                aria-label="Decrease quantity"
              >
                <Minus className="size-3.5" aria-hidden="true" />
              </button>
              <output className="tabular w-8 text-center text-sm font-semibold">{line.quantity}</output>
              <button
                type="button"
                onClick={() => cart.setQuantity(line.productId, line.quantity + 1)}
                disabled={line.quantity >= max}
                className="flex size-9 items-center justify-center disabled:opacity-40"
                aria-label="Increase quantity"
              >
                <Plus className="size-3.5" aria-hidden="true" />
              </button>
            </div>
            <div className="tabular text-right">
              {issue === "too_many" ? (
                <button
                  type="button"
                  onClick={() => cart.setQuantity(line.productId, product.stockQuantity)}
                  className="text-sm font-semibold text-amber-900 underline dark:text-amber-400"
                >
                  Only {product.stockQuantity} in stock. Change to {product.stockQuantity}
                </button>
              ) : (
                <>
                  <p className="font-bold text-ink">{formatKes(row.lineTotalKes)}</p>
                  {line.quantity > 1 ? (
                    <p className="text-xs text-ink-subtle">{formatKes(product.priceKes)} each</p>
                  ) : null}
                </>
              )}
            </div>
          </div>
        ) : null}
      </div>
    </li>
  );
}
