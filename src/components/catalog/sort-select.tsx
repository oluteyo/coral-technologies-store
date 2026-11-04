"use client";

import { sortOptions, type SortKey } from "@/lib/catalog/filters";

/**
 * Sort menu. It belongs to the filter form (via the `form` attribute), so
 * changing it re-submits the current filters with the new order.
 */
export function SortSelect({ formId, value }: { formId: string; value: SortKey }) {
  return (
    <div className="flex items-center gap-2">
      <label htmlFor="sort" className="text-sm text-ink-muted whitespace-nowrap">
        Sort by
      </label>
      <select
        id="sort"
        name="sort"
        form={formId}
        defaultValue={value}
        onChange={(e) => e.currentTarget.form?.requestSubmit()}
        className="h-10 rounded-lg border border-line bg-surface px-3 text-sm text-ink focus:border-brand-blue focus:outline-none focus:ring-2 focus:ring-brand-blue/20"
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
