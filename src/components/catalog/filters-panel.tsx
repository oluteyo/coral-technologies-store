import Form from "next/form";
import Link from "next/link";
import { PHONES_CATEGORY } from "@/config/catalog";
import { filtersToQuery, type CatalogFilters } from "@/lib/catalog/filters";
import type { CatalogScope, FacetOption, FacetOptions } from "@/server/catalog";
import { FiltersToggle } from "./filters-toggle";

/**
 * The filter form. It's a GET form (Next.js <Form>): with JavaScript it updates
 * the products in place, without reloading the page; without JavaScript it
 * still works as a normal form. Every filtered view has its own shareable URL.
 * On phones it folds behind a "Filters" button (FiltersToggle).
 *
 * Every option shows how many laptops match it in this section. Common
 * sizes (e.g. 16 GB, 1 TB) are always offered; ones with 0 are greyed but
 * still clickable, leading to a "nothing matches – ask us" message.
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
  const stockedBrands = facets.brands.filter((b) => b.count > 0 || filters.brand.includes(b.value));
  const otherBrands = facets.brands.filter((b) => !stockedBrands.includes(b));
  // Processor, generation, SSD/HDD and 2-in-1 only make sense for computers;
  // RAM and storage for computers, phones and tablets. TVs, sound bars,
  // monitors and accessories get brand, price and condition only.
  // (No kind = the whole shop or a brand page: show everything.)
  const kind = scope.kind ?? (scope.categorySlug === PHONES_CATEGORY ? "phone" : undefined);
  const computers = !kind || kind === "laptop" || kind === "desktop";
  const memory = computers || kind === "phone" || kind === "tablet";
  const priceHref = (min?: number, max?: number) => action + filtersToQuery({ ...filters, min, max, page: 1 });

  return (
    <FiltersToggle activeCount={activeCount}>
      {/* Keyed by the current filters, so the ticks always match the URL after an in-place update. */}
      <Form key={filtersToQuery(filters)} id={formId} action={action} scroll={false} className="space-y-6 px-4 pt-4 lg:p-0">
        {filters.q ? <input type="hidden" name="q" value={filters.q} /> : null}

        <div className="hidden lg:block">
          <SubmitRow action={action} filters={filters} activeCount={activeCount} />
        </div>

        <label className="flex items-center gap-2 text-sm font-medium text-ink">
          <input type="checkbox" name="inStock" value="1" defaultChecked={filters.inStock} className="size-4 accent-brand-blue" />
          In stock only
        </label>

        {!scope.brand ? (
          <fieldset>
            <legend className="text-sm font-semibold text-brand-navy">Brand</legend>
            <Options name="brand" options={stockedBrands} selected={filters.brand} />
            {otherBrands.length ? (
              <details className="mt-2">
                <summary className="cursor-pointer text-sm font-medium text-brand-blue">More brands ({otherBrands.length})</summary>
                <Options name="brand" options={otherBrands} selected={filters.brand} />
              </details>
            ) : null}
          </fieldset>
        ) : null}

        <fieldset>
          <legend className="text-sm font-semibold text-brand-navy">Price (KES)</legend>
          <ul className="mt-2 space-y-1">
            {facets.priceRanges.map((r) => {
              const min = "min" in r ? r.min : undefined;
              const max = "max" in r ? r.max : undefined;
              const active = filters.min === min && filters.max === max;
              return (
                <li key={r.label}>
                  <Link
                    href={priceHref(min, max)}
                    aria-current={active ? "true" : undefined}
                    className={`flex justify-between rounded px-1 py-0.5 text-sm hover:text-brand-blue ${active ? "font-semibold text-brand-blue" : r.count ? "text-ink" : "text-ink-subtle"}`}
                  >
                    <span>{r.label}</span>
                    <Count n={r.count} />
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <PriceInput name="min" label="Min" value={filters.min} placeholder={facets.priceMin?.toString() ?? "0"} />
            <PriceInput name="max" label="Max" value={filters.max} placeholder={facets.priceMax?.toString() ?? ""} />
          </div>
        </fieldset>

        {computers ? (
          <Group legend="Processor" name="processor" options={facets.processors} selected={filters.processor} collapseEmpty />
        ) : null}
        {computers && facets.generations.length ? (
          <Group legend="Processor generation" name="gen" options={facets.generations} selected={filters.gen.map(String)} />
        ) : null}
        {memory ? (
          <>
            <Group legend="RAM" name="ram" options={facets.ram} selected={filters.ram.map(String)} />
            <Group legend={computers ? "Storage size" : "Storage"} name="storage" options={facets.storage} selected={filters.storage.map(String)} />
          </>
        ) : null}
        {computers ? (
          <>
            <Group legend="Storage type" name="storageType" options={facets.storageTypes} selected={filters.storageType} />
            <Group legend="Features" name="feature" options={facets.features} selected={filters.feature} />
          </>
        ) : null}
        {facets.conditions.length > 1 ? (
          <Group legend="Condition" name="condition" options={facets.conditions} selected={filters.condition} />
        ) : null}

        {/* In the phone drawer this bar stays at the bottom while the filters scroll. */}
        <div className="sticky bottom-0 -mx-4 border-t border-line bg-surface px-4 py-3 lg:static lg:mx-0 lg:border-0 lg:bg-transparent lg:p-0">
          <SubmitRow action={action} filters={filters} activeCount={activeCount} />
        </div>
      </Form>
    </FiltersToggle>
  );
}

function SubmitRow({ action, filters, activeCount }: { action: string; filters: CatalogFilters; activeCount: number }) {
  return (
    <div className="flex gap-2">
      <button type="submit" className="h-11 flex-1 rounded-lg bg-brand-blue text-sm font-semibold text-white hover:bg-brand-blue-hover">
        Apply filters
      </button>
      {activeCount ? (
        <Link
          href={filters.q ? `${action}?q=${encodeURIComponent(filters.q)}` : action}
          className="flex h-11 items-center rounded-lg border border-line px-3 text-sm font-semibold text-brand-navy hover:border-brand-blue"
        >
          Clear all
        </Link>
      ) : null}
    </div>
  );
}

function PriceInput({ name, label, value, placeholder }: { name: string; label: string; value?: number; placeholder: string }) {
  return (
    <label className="text-xs text-ink-muted">
      {label}
      <input
        type="number"
        name={name}
        inputMode="numeric"
        min={0}
        step={500}
        defaultValue={value}
        placeholder={placeholder}
        className="mt-1 h-10 w-full rounded-lg border border-line px-2 text-sm text-ink focus:border-brand-blue focus:outline-none"
      />
    </label>
  );
}

const Count = ({ n }: { n: number }) => <span className="tabular-nums text-xs text-ink-subtle">{n}</span>;

type Opt = FacetOption<string | number>;

function Options({ name, options, selected }: { name: string; options: Opt[]; selected: string[] }) {
  return (
    <div className="mt-2 space-y-1.5">
      {options.map((o) => (
        <label key={String(o.value)} className={`flex items-center gap-2 text-sm ${o.count ? "text-ink" : "text-ink-subtle"}`}>
          <input
            type="checkbox"
            name={name}
            value={String(o.value)}
            defaultChecked={selected.includes(String(o.value))}
            className="size-4 accent-brand-blue"
          />
          <span className="flex-1">{o.label}</span>
          <Count n={o.count} />
        </label>
      ))}
    </div>
  );
}

/** A checkbox group. With collapseEmpty, options with 0 matches fold under "More". */
function Group({
  legend,
  name,
  options,
  selected,
  collapseEmpty,
}: {
  legend: string;
  name: string;
  options: Opt[];
  selected: string[];
  collapseEmpty?: boolean;
}) {
  if (!options.length) return null;
  const shown = collapseEmpty ? options.filter((o) => o.count > 0 || selected.includes(String(o.value))) : options;
  const rest = options.filter((o) => !shown.includes(o));
  return (
    <fieldset>
      <legend className="text-sm font-semibold text-brand-navy">{legend}</legend>
      <Options name={name} options={shown} selected={selected} />
      {rest.length ? (
        <details className="mt-2">
          <summary className="cursor-pointer text-sm font-medium text-brand-blue">More ({rest.length})</summary>
          <Options name={name} options={rest} selected={selected} />
        </details>
      ) : null}
    </fieldset>
  );
}
