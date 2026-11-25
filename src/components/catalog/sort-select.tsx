"use client";

import { sortOptions, type SortKey } from "@/lib/catalog/filters";

/**
 * Sort menu. It belongs to the filter form (via the `form` attribute), so
 * changing it re-submits the current filters with the new order.
 */
export function SortSelect({ formId, value }: { formId: string; value: SortKey }) {
  return (
    <div className="flex items-center gap-2">
      <label htmlFor="sort" className="sr-only sm:not-sr-only sm:text-sm sm:whitespace-nowrap sm:text-ink-muted">
        Sort by
      </label>
      <select
        id="sort"
        name="sort"
        form={formId}
        defaultValue={value}
        onChange={(e) => e.currentTarget.form?.requestSubmit()}
        className="h-10 rounded-full border border-line bg-surface pr-8 pl-4 text-sm font-semibold text-ink hover:border-ink focus:border-brand-blue focus:outline-none focus:ring-2 focus:ring-brand-blue/20"
      >
        {Object.entries(sortOptions).map(([key, label]) => (
          <option key={key} value={key}>
            {label}
          </option>
        ))}
      </select>
    </div>
  );
}
