import Form from "next/form";
import { Search } from "lucide-react";

/**
 * Search box. Submitting goes to /shop?q=... in place, without reloading the
 * page (Next.js <Form>); it still works without JavaScript, and every search
 * has a shareable URL.
 */
export function SearchForm({
  id,
  className = "",
  defaultValue,
  tone = "muted",
}: {
  id: string;
  className?: string;
  defaultValue?: string;
  /**
   * "muted": the usual grey field, for a white/themed row. "light": a crisp
   * white field with a solid orange search button, for sitting directly on
   * the burgundy/orange header — fixed colours, since that header no longer
   * follows the page's light/dark theme.
   */
  tone?: "muted" | "light";
}) {
  return (
    <Form action="/shop" role="search" className={`relative ${className}`}>
      <label htmlFor={id} className="sr-only">
        Search products
      </label>
      <input
        id={id}
        name="q"
        type="search"
        defaultValue={defaultValue}
        placeholder={tone === "light" ? "Search laptops, TVs, phones..." : "What are you looking for?"}
        autoComplete="off"
        maxLength={100}
        className={
          tone === "light"
            ? "h-12 w-full rounded-md border border-transparent bg-white pr-28 pl-4 text-[0.95rem] text-ink placeholder:text-ink-subtle focus:outline-none sm:h-[3.25rem]"
            : "h-12 w-full rounded-full border border-transparent bg-mist pl-12 pr-4 text-[0.95rem] text-ink placeholder:text-ink-subtle hover:bg-fog focus:border-ink focus:bg-surface focus:outline-none"
        }
      />
      <button
        type="submit"
        aria-label="Search"
        className={
          tone === "light"
            ? "absolute inset-y-1 right-1 flex items-center gap-1.5 rounded px-4 text-sm font-semibold text-white bg-[#bd0908] hover:bg-[#9c0706]"
            : "absolute inset-y-0 left-1 flex w-11 items-center justify-center rounded-full text-ink"
        }
      >
        <Search className="size-5" aria-hidden="true" />
        {tone === "light" ? <span className="hidden sm:inline">Search</span> : null}
      </button>
    </Form>
  );
}
