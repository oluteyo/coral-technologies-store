/**
 * What sort of products a category holds. It decides which specification
 * form the admin sees (see specs.ts). A new category just picks a kind;
 * nothing in the database has to change.
 */
export const CATEGORY_KINDS = ["laptop", "phone", "desktop", "aio", "tablet", "monitor", "tv", "audio", "accessory", "networking", "other"] as const;
export type CategoryKind = (typeof CATEGORY_KINDS)[number];

export const isCategoryKind = (v: unknown): v is CategoryKind => CATEGORY_KINDS.includes(v as CategoryKind);
