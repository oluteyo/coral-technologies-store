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
}: {
  id: string;
  className?: string;
  defaultValue?: string;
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
        placeholder="Search laptops and phones, e.g. EliteBook, Galaxy, 16GB"
        autoComplete="off"
        maxLength={100}
        className="h-11 w-full rounded-lg border border-line bg-surface pl-4 pr-12 text-sm text-ink placeholder:text-ink-subtle focus:border-brand-blue focus:outline-none focus:ring-2 focus:ring-brand-blue/20"
      />
      <button
        type="submit"
        className="absolute inset-y-1 right-1 flex w-10 items-center justify-center rounded-md bg-brand-blue text-white transition-colors hover:bg-brand-blue-hover"
        aria-label="Search"
      >
        <Search className="size-4" aria-hidden="true" />
      </button>
    </Form>
  );
}
