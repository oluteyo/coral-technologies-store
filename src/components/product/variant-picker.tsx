import Link from "next/link";
import { conditionLabel, formatKes, formatStorage } from "@/lib/catalog/format";
import type { ProductCardData } from "@/server/catalog";

type Config = Pick<ProductCardData, "id" | "slug" | "name" | "priceKes" | "stockQuantity" | "condition" | "ramGb" | "storageGb" | "attributes">;

type Dimension = { key: string; label: string; value: (c: Config) => string | null; text: (v: string) => string };

const dimensions: Dimension[] = [
  { key: "condition", label: "Condition", value: (c) => c.condition ?? null, text: (v) => conditionLabel(v as Config["condition"]) ?? v },
  { key: "storage", label: "Storage", value: (c) => (c.storageGb ? String(c.storageGb) : null), text: (v) => formatStorage(Number(v)) },
  { key: "ram", label: "RAM", value: (c) => (c.ramGb ? String(c.ramGb) : null), text: (v) => `${v} GB` },
  {
    key: "colour",
    label: "Colour",
    value: (c) => {
      const v = (c.attributes as Record<string, unknown> | null)?.colour;
      return typeof v === "string" && v ? v : null;
    },
    text: (v) => v,
  },
];

/**
 * Other listings of the same model (same brand, model and category), shown
 * as one row of tiles per detail that differs: condition, storage, RAM,
 * colour. Each tile links to the closest matching listing and shows its real
 * price. Only rows where there's an actual choice are shown.
 */
export function VariantPicker({ current, configurations }: { current: Config; configurations: Config[] }) {
  const all = configurations.some((c) => c.id === current.id) ? configurations : [current, ...configurations];
  const rows = dimensions
    .map((dim) => {
      const values = [...new Set(all.map(dim.value).filter((v): v is string => v !== null))];
      if (values.length < 2) return null;
      const numeric = values.every((v) => /^\d+$/.test(v));
      if (numeric) values.sort((a, b) => Number(a) - Number(b));
      const tiles = values.map((v) => {
        // The listing with this value that matches the current one on the most other details, then the cheapest.
        const score = (c: Config) => dimensions.filter((d) => d !== dim && d.value(c) === d.value(current)).length;
        const best = all
          .filter((c) => dim.value(c) === v)
          .sort((a, b) => (dim.value(current) === v && a.id === current.id ? -1 : 0) || score(b) - score(a) || a.priceKes - b.priceKes)[0];
        return { value: v, config: best, selected: dim.value(current) === v };
      });
      return { dim, tiles };
    })
    .filter((r) => r !== null);

  // The listings differ in something else (e.g. processor): list them by name.
  if (!rows.length) {
    return (
      <div>
        <p id="variant-other" className="text-sm font-bold text-ink">
          Other versions of this model
        </p>
        <ul aria-labelledby="variant-other" className="mt-2 grid gap-2 sm:grid-cols-2">
          {all.map((c) => (
            <li key={c.id}>
              <Link
                prefetch
                href={`/product/${c.slug}`}
                scroll={false}
                aria-current={c.id === current.id ? "true" : undefined}
                className={`flex h-full flex-col rounded-lg border px-3 py-2.5 text-sm transition-colors ${
                  c.id === current.id ? "border-ink ring-1 ring-ink" : "border-line hover:border-ink"
                }`}
              >
                <span className="font-semibold text-ink">{c.name}</span>
                <span className="tabular mt-0.5 text-ink-muted">{formatKes(c.priceKes)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {rows.map(({ dim, tiles }) => (
        <div key={dim.key}>
          <p id={`variant-${dim.key}`} className="text-sm font-bold text-ink">
            {dim.label}
          </p>
          <ul aria-labelledby={`variant-${dim.key}`} className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {tiles.map((t) => (
              <li key={t.value}>
                <Link
                  prefetch
                  href={`/product/${t.config.slug}`}
                  scroll={false}
                  aria-current={t.selected ? "true" : undefined}
                  className={`flex h-full flex-col rounded-lg border px-3 py-2.5 text-sm transition-colors ${
                    t.selected ? "border-ink bg-surface ring-1 ring-ink" : "border-line hover:border-ink"
                  }`}
                >
                  <span className="font-semibold text-ink">{dim.text(t.value)}</span>
                  <span className="tabular mt-0.5 text-ink-muted">{formatKes(t.config.priceKes)}</span>
                  {t.config.stockQuantity <= 0 ? <span className="mt-0.5 text-xs text-ink-subtle">Out of stock</span> : null}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
