import Link from "next/link";
import { processorFamilies, type CatalogFilters } from "@/lib/catalog/filters";
import { conditionLabels, formatStorage } from "@/lib/catalog/format";
import type { CatalogScope, FacetOptions } from "@/server/catalog";
import { FiltersToggle } from "./filters-toggle";

/**
 * The filter form. It is a plain GET form, so filtering works without
 * JavaScript and every filtered view has its own shareable URL.
 * On phones it folds behind a "Filters" button (FiltersToggle).
 */
export function FiltersPanel({
  formId,
  action,
  filters,
  facets,
  scope,
  activeCount,
}: {
  formId: string;
  action: string;
  filters: CatalogFilters;
  facets: FacetOptions;
  scope: CatalogScope;
  activeCount: number;
}) {
  return (
    <FiltersToggle activeCount={activeCount}>
      <form id={formId} action={action} className="space-y-6 border-t border-line p-4 lg:border-0 lg:p-0">
        {filters.q ? <input type="hidden" name="q" value={filters.q} /> : null}

        <label className="flex items-center gap-2 text-sm font-medium text-ink">
          <input
            type="checkbox"
            name="inStock"
            value="1"
            defaultChecked={filters.inStock}
            className="size-4 accent-brand-blue"
          />
          In stock only
        </label>

        {!scope.brand && facets.brands.length > 1 ? (
          <CheckGroup
            legend="Brand"
            name="brand"
            options={facets.brands.map((b) => ({ value: b.toLowerCase(), label: b }))}
            selected={filters.brand}
          />
        ) : null}

        {facets.conditions.length > 1 ? (
          <CheckGroup
            legend="Condition"
            name="condition"
            options={facets.conditions.map((c) => ({ value: c, label: conditionLabels[c] }))}
            selected={filters.condition}
          />
        ) : null}

        <fieldset>
          <legend className="text-sm font-semibold text-brand-navy">Price (KES)</legend>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <label className="text-xs text-ink-muted">
              Min
              <input
                type="number"
                name="min"
                inputMode="numeric"
                min={0}
                step={500}
                defaultValue={filters.min}
                placeholder={facets.priceMin?.toString() ?? "0"}
                className="mt-1 h-10 w-full rounded-lg border border-line px-2 text-sm text-ink focus:border-brand-blue focus:outline-none"
              />
            </label>
            <label className="text-xs text-ink-muted">
              Max
              <input
                type="number"
                name="max"
                inputMode="numeric"
                min={0}
                step={500}
                defaultValue={filters.max}
                placeholder={facets.priceMax?.toString() ?? ""}
                className="mt-1 h-10 w-full rounded-lg border border-line px-2 text-sm text-ink focus:border-brand-blue focus:outline-none"
              />
            </label>
          </div>
        </fieldset>

        {facets.processors.length ? (
          <CheckGroup
            legend="Processor"
            name="processor"
            options={facets.processors.map((p) => ({ value: p, label: processorFamilies[p].label }))}
            selected={filters.processor}
          />
        ) : null}

        {facets.ram.length ? (
          <CheckGroup
            legend="RAM"
            name="ram"
            options={facets.ram.map((r) => ({ value: String(r), label: `${r} GB` }))}
            selected={filters.ram.map(String)}
          />
        ) : null}

        {facets.storage.length ? (
          <CheckGroup
            legend="Storage"
            name="storage"
            options={facets.storage.map((s) => ({ value: String(s), label: formatStorage(s) }))}
            selected={filters.storage.map(String)}
          />
        ) : null}

        <div className="flex gap-2">
          <button
            type="submit"
            className="h-11 flex-1 rounded-lg bg-brand-blue text-sm font-semibold text-white hover:bg-brand-blue-hover"
          >
            Apply filters
          </button>
          {activeCount ? (
            <Link
              href={filters.q ? `${action}?q=${encodeURIComponent(filters.q)}` : action}
              className="flex h-11 items-center rounded-lg border border-line px-3 text-sm font-semibold text-brand-navy hover:border-brand-blue"
            >
              Clear
            </Link>
          ) : null}
        </div>
      </form>
    </FiltersToggle>
  );
}

function CheckGroup({
  legend,
  name,
  options,
  selected,
}: {
  legend: string;
  name: string;
  options: { value: string; label: string }[];
  selected: string[];
}) {
  return (
    <fieldset>
      <legend className="text-sm font-semibold text-brand-navy">{legend}</legend>
      <div className="mt-2 space-y-1.5">
        {options.map((o) => (
          <label key={o.value} className="flex items-center gap-2 text-sm text-ink">
            <input
              type="checkbox"
              name={name}
              value={o.value}
              defaultChecked={selected.includes(o.value)}
              className="size-4 accent-brand-blue"
            />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
