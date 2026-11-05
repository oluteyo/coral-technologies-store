import "server-only";

import type { ProductFormInput } from "@/lib/admin/product-schema";
import type { EditableProduct } from "./queries";

const s = (v: string | null | undefined) => v ?? "";
const n = (v: number | null | undefined) => (v === null || v === undefined ? "" : String(v));

export function emptyProduct(categoryId = ""): ProductFormInput {
  return {
    name: "", slug: "", brand: "", model: "", categoryId, condition: "", warranty: "", description: "",
    priceKes: "", compareAtPriceKes: "", processor: "", ramGb: "", storageGb: "", storageType: "",
    graphics: "", display: "", operatingSystem: "", specs: [], isPublished: true, isFeatured: false,
    featuredRank: "1000", initialStock: "",
  };
}

/** Turns a saved product into form values (numbers as text for the inputs). */
export function productToForm(p: EditableProduct): ProductFormInput {
  return {
    name: p.name, slug: p.slug, brand: p.brand, model: s(p.model), categoryId: p.categoryId, condition: p.condition ?? "",
    warranty: s(p.warranty), description: s(p.description), priceKes: String(p.priceKes),
    compareAtPriceKes: n(p.compareAtPriceKes), processor: s(p.processor), ramGb: n(p.ramGb), storageGb: n(p.storageGb),
    storageType: (p.storageType ?? "") as ProductFormInput["storageType"], graphics: s(p.graphics), display: s(p.display),
    operatingSystem: s(p.operatingSystem), specs: p.specifications.map((x) => ({ label: x.label, value: x.value })),
    isPublished: p.isPublished, isFeatured: p.isFeatured, featuredRank: String(p.featuredRank), initialStock: "",
  };
}
