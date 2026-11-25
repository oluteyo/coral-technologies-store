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
        placeholder="What are you looking for?"
        autoComplete="off"
        maxLength={100}
        className="h-12 w-full rounded-full border border-transparent bg-mist pl-12 pr-4 text-[0.95rem] text-ink placeholder:text-ink-subtle hover:bg-fog focus:border-ink focus:bg-surface focus:outline-none"
      />
      <button
        type="submit"
        className="absolute inset-y-0 left-1 flex w-11 items-center justify-center rounded-full text-ink"
        aria-label="Search"
      >
        <Search className="size-5" aria-hidden="true" />
      </button>
    </Form>
  );
}
