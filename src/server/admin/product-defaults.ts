import "server-only";

import type { ProductFormInput } from "@/lib/admin/product-schema";
import { attributesToForm, liftLegacySpecs, type CategoryKind } from "@/lib/catalog/specs";
import type { EditableProduct } from "./queries";

const s = (v: string | null | undefined) => v ?? "";
const n = (v: number | null | undefined) => (v === null || v === undefined ? "" : String(v));

export function emptyProduct(categoryId = "", kind: CategoryKind = "other"): ProductFormInput {
  return {
    name: "", slug: "", brand: "", model: "", categoryId, kind, condition: "", warranty: "", description: "",
    priceKes: "", compareAtPriceKes: "", processor: "", ramGb: "", storageGb: "", storageType: "",
    graphics: "", display: "", operatingSystem: "", attributes: {}, specs: [], isPublished: true, isFeatured: false,
    featuredRank: "1000", initialStock: "",
  };
}

/**
 * Turns a saved product into form values (numbers as text for the inputs).
 * Details saved by the earlier forms as plain specifications ("Touchscreen:
 * Yes", "Battery: 5000 mAh") are moved into their proper fields here, so the
 * next save stores them in the structured form.
 */
export function productToForm(p: EditableProduct): ProductFormInput {
  const kind = p.category.kind;
  const lifted = liftLegacySpecs(kind, p.specifications.map((x) => ({ label: x.label, value: x.value })));
  return {
    name: p.name, slug: p.slug, brand: p.brand, model: s(p.model), categoryId: p.categoryId, kind, condition: p.condition ?? "",
    warranty: s(p.warranty), description: s(p.description), priceKes: String(p.priceKes),
    compareAtPriceKes: n(p.compareAtPriceKes), processor: s(p.processor), ramGb: n(p.ramGb), storageGb: n(p.storageGb),
    storageType: s(p.storageType), graphics: s(p.graphics), display: s(p.display),
    operatingSystem: s(p.operatingSystem),
    attributes: { ...lifted.found, ...attributesToForm(p.attributes) },
    specs: lifted.keep,
    isPublished: p.isPublished, isFeatured: p.isFeatured, featuredRank: String(p.featuredRank), initialStock: "",
  };
}

/**
 * "Add another configuration": a new listing copied from an existing one
 * (same model, details and description), ready to change the RAM, storage or
 * colour. Name, web address and stock start empty.
 */
export function productCopyToForm(p: EditableProduct): ProductFormInput {
  return { ...productToForm(p), name: "", slug: "", initialStock: "", isFeatured: false, featuredRank: "1000" };
}
