import Form from "next/form";
import Link from "next/link";
import { PHONES_CATEGORY } from "@/config/catalog";
import { findDepartment, type FacetDef } from "@/config/departments";
import { filtersToQuery, type CatalogFilters } from "@/lib/catalog/filters";
import type { CatalogScope, FacetOption, FacetOptions } from "@/server/catalog";
import { FiltersToggle, type QuickFilter } from "./filters-toggle";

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
  aside,
}: {
  formId: string;
  action: string;
  filters: CatalogFilters;
  facets: FacetOptions;
  scope: CatalogScope;
  activeCount: number;
  /** Result count and sort menu, shown at the right of the filter bar. */
  aside: React.ReactNode;
}) {
  const stockedBrands = facets.brands.filter((b) => b.count > 0 || filters.brand.includes(b.value));
  const otherBrands = facets.brands.filter((b) => !stockedBrands.includes(b));
  const department = scope.department ? findDepartment(scope.department) : undefined;
  // Department pages list their own filters (src/config/departments.ts). Elsewhere
  // (whole shop, brand pages): processor, generation, SSD/HDD and 2-in-1 only for
  // computers; RAM and storage for computers and phones.
  const kind = scope.kind ?? (scope.categorySlug === PHONES_CATEGORY ? "phone" : undefined);
  const computers = !kind || kind === "laptop" || kind === "desktop" || kind === "aio";
  const memory = computers || kind === "phone" || kind === "tablet";
  const order: FacetDef[] = department
    ? department.facets
    : [
        "brand",
        "price",
        ...(computers ? (["processor", "gen"] as const) : []),
        ...(memory ? (["ram", "storage"] as const) : []),
        ...(computers ? (["storageType", "feature"] as const) : []),
        "condition",
      ];
  const priceHref = (min?: number, max?: number) => action + filtersToQuery({ ...filters, min, max, page: 1 });

  const render = (facet: FacetDef) => {
    if (typeof facet === "object") {
      const group = facets.attributes.find((a) => a.key === facet.attr);
      if (!group?.options.length) return null; // never an empty control
      return (
        <Group
          key={facet.attr}
          legend={facet.label}
          name={`f_${facet.attr}`}
          options={group.options}
          selected={filters.attr[facet.attr] ?? []}
          limit={8}
        />
      );
    }
    switch (facet) {
      case "brand":
        return scope.brand ? null : (
          <fieldset key="brand">
            <legend className="text-[0.95rem] font-bold text-ink">Brand</legend>
            <Options name="brand" options={stockedBrands} selected={filters.brand} />
            {otherBrands.length ? (
              <details className="mt-2">
                <summary className="cursor-pointer text-sm font-medium text-brand-blue">More brands ({otherBrands.length})</summary>
                <Options name="brand" options={otherBrands} selected={filters.brand} />
              </details>
            ) : null}
          </fieldset>
        );
      case "price":
        return (
          <fieldset key="price">
            <legend className="text-[0.95rem] font-bold text-ink">Price (KES)</legend>
            <ul className="mt-2 space-y-1">
              {facets.priceRanges.map((r) => {
                const min = "min" in r ? r.min : undefined;
                const max = "max" in r ? r.max : undefined;
                const active = filters.min === min && filters.max === max;
                return (
                  <li key={r.label}>
                    <Link
                      href={priceHref(min, max)}
                      scroll={false}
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
        );
      case "processor":
        return <Group key="processor" legend="Processor" name="processor" options={facets.processors} selected={filters.processor} collapseEmpty />;
      case "gen":
        return facets.generations.length ? (
          <Group key="gen" legend="Processor generation" name="gen" options={facets.generations} selected={filters.gen.map(String)} />
        ) : null;
      case "ram":
        return <Group key="ram" legend="RAM" name="ram" options={facets.ram} selected={filters.ram.map(String)} />;
      case "storage":
        return <Group key="storage" legend={computers ? "Storage size" : "Storage"} name="storage" options={facets.storage} selected={filters.storage.map(String)} />;
      case "storageType":
        return <Group key="storageType" legend="Storage type" name="storageType" options={facets.storageTypes} selected={filters.storageType} />;
      case "feature":
        return <Group key="feature" legend="Features" name="feature" options={facets.features} selected={filters.feature} />;
      case "condition":
        return facets.conditions.length > (department ? 0 : 1) ? (
          <Group key="condition" legend="Condition" name="condition" options={facets.conditions} selected={filters.condition} />
        ) : null;
      case "warranty":
        return facets.warranty > 0 || filters.warranty ? (
          <fieldset key="warranty">
            <legend className="text-[0.95rem] font-bold text-ink">Warranty</legend>
            <label className="mt-2 flex items-center gap-2 text-sm text-ink">
              <input type="checkbox" name="warranty" value="1" defaultChecked={filters.warranty} className="size-4 accent-brand-blue" />
              <span className="flex-1">Warranty included</span>
              <Count n={facets.warranty} />
            </label>
          </fieldset>
        ) : null;
      case "battery":
        return facets.battery.some((b) => b.count > 0) || filters.battery !== undefined ? (
          <fieldset key="battery">
            <legend className="text-[0.95rem] font-bold text-ink">Battery health</legend>
            <div className="mt-2 space-y-1.5">
              <label className="flex items-center gap-2 text-sm text-ink">
                <input type="radio" name="battery" value="" defaultChecked={filters.battery === undefined} className="size-4 accent-brand-blue" />
                Any
              </label>
              {facets.battery.map((b) => (
                <label key={b.value} className={`flex items-center gap-2 text-sm ${b.count ? "text-ink" : "text-ink-subtle"}`}>
                  <input type="radio" name="battery" value={b.value} defaultChecked={filters.battery === b.value} className="size-4 accent-brand-blue" />
                  <span className="flex-1">{b.label}</span>
                  <Count n={b.count} />
                </label>
              ))}
            </div>
          </fieldset>
        ) : null;
    }
  };

  // Each filter that has options, wrapped so a quick pill can open the panel at it.
  const rendered = order.flatMap((facet) => {
    const el = render(facet);
    if (!el) return [];
    const key = typeof facet === "object" ? facet.attr : facet;
    return [{ key, facet, el }];
  });
  const quick: QuickFilter[] = rendered.slice(0, 5).map(({ key, facet }) => ({
    key,
    label: typeof facet === "object" ? facet.label : facetLabels[facet],
    active: activeIn(filters, facet),
  }));

  return (
    <FiltersToggle activeCount={activeCount} quick={quick} aside={aside}>
      {/* Keyed by the current filters, so the ticks always match the URL after an in-place update. */}
      <Form key={filtersToQuery(filters)} id={formId} action={action} scroll={false}>
        {filters.q ? <input type="hidden" name="q" value={filters.q} /> : null}

        <div className="divide-y divide-line px-5">
          <div id="facet-inStock" className="py-5">
            <label className="flex items-center gap-2.5 text-[0.95rem] font-bold text-ink">
              <input type="checkbox" name="inStock" value="1" defaultChecked={filters.inStock} className="size-4 accent-brand-blue" />
              In stock only
            </label>
          </div>
          {rendered.map(({ key, el }) => (
            <div key={key} id={`facet-${key}`} className="scroll-mt-4 py-5">
              {el}
            </div>
          ))}
        </div>

        {/* This bar stays at the bottom of the panel while the filters scroll. */}
        <div className="sticky bottom-0 border-t border-line bg-surface px-5 py-3">
          <SubmitRow action={action} filters={filters} activeCount={activeCount} />
        </div>
      </Form>
    </FiltersToggle>
  );
}

function SubmitRow({ action, filters, activeCount }: { action: string; filters: CatalogFilters; activeCount: number }) {
  return (
    <div className="flex gap-2">
      <button type="submit" className="h-12 flex-1 rounded-full bg-ink-fixed text-sm font-semibold text-white hover:bg-brand-navy">
        Show results
      </button>
      {activeCount ? (
        <Link
          href={filters.q ? `${action}?q=${encodeURIComponent(filters.q)}` : action}
          className="flex h-12 items-center rounded-full border border-line px-5 text-sm font-semibold text-ink hover:border-ink"
        >
          Reset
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
  limit,
}: {
  legend: string;
  name: string;
  options: Opt[];
  selected: string[];
  collapseEmpty?: boolean;
  /** Show at most this many; the rest fold under "More". */
  limit?: number;
}) {
  if (!options.length) return null;
  let shown = collapseEmpty ? options.filter((o) => o.count > 0 || selected.includes(String(o.value))) : options;
  if (limit && shown.length > limit) shown = shown.filter((o, i) => i < limit || selected.includes(String(o.value)));
  const rest = options.filter((o) => !shown.includes(o));
  return (
    <fieldset>
      <legend className="text-[0.95rem] font-bold text-ink">{legend}</legend>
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

const facetLabels: Record<Exclude<FacetDef, object>, string> = {
  brand: "Brand",
  price: "Price",
  processor: "Processor",
  gen: "Generation",
  ram: "RAM",
  storage: "Storage",
  storageType: "Storage type",
  feature: "Features",
  condition: "Condition",
  warranty: "Warranty",
  battery: "Battery health",
};

/** How many values of this filter are ticked, for the pill above the products. */
function activeIn(f: CatalogFilters, facet: FacetDef): number {
  if (typeof facet === "object") return f.attr[facet.attr]?.length ?? 0;
  switch (facet) {
    case "price":
      return f.min !== undefined || f.max !== undefined ? 1 : 0;
    case "warranty":
      return f.warranty ? 1 : 0;
    case "battery":
      return f.battery !== undefined ? 1 : 0;
    default:
      return (f[facet] as unknown[]).length;
  }
}
