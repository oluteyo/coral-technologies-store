-- TVs and sound bars: two new kinds of product, each with its own category.
-- Only the allowed list of kinds changes; existing categories and products are untouched.
ALTER TABLE "categories" DROP CONSTRAINT "categories_kind_valid";--> statement-breakpoint
ALTER TABLE "categories" ADD CONSTRAINT "categories_kind_valid" CHECK ("categories"."kind" IN ('laptop', 'phone', 'desktop', 'tablet', 'monitor', 'tv', 'audio', 'accessory', 'networking', 'other'));--> statement-breakpoint
INSERT INTO "categories" ("slug", "name", "description", "sort_order", "kind") VALUES
  ('tvs', 'TVs', 'Smart TVs from Samsung, LG, Hisense, TCL and more', 46, 'tv'),
  ('sound-bars', 'Sound bars', 'Sound bars and home audio', 47, 'audio')
ON CONFLICT ("slug") DO NOTHING;
