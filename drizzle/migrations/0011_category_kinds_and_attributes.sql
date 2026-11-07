ALTER TABLE "categories" ADD COLUMN "kind" text DEFAULT 'other' NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "attributes" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
CREATE INDEX "products_attributes_idx" ON "products" USING gin ("attributes");--> statement-breakpoint
ALTER TABLE "categories" ADD CONSTRAINT "categories_kind_valid" CHECK ("categories"."kind" IN ('laptop', 'phone', 'desktop', 'tablet', 'monitor', 'accessory', 'networking', 'other'));--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_attributes_object" CHECK (jsonb_typeof("products"."attributes") = 'object');--> statement-breakpoint
-- Existing categories get their kind; unknown ones stay 'other'.
UPDATE "categories" SET "kind" = CASE "slug"
  WHEN 'business-laptops' THEN 'laptop'
  WHEN 'gaming-laptops' THEN 'laptop'
  WHEN 'desktops' THEN 'desktop'
  WHEN 'phones' THEN 'phone'
  WHEN 'accessories' THEN 'accessory'
  ELSE "kind" END;--> statement-breakpoint
UPDATE "categories" SET "name" = 'Computer accessories' WHERE "slug" = 'accessories' AND "name" = 'Accessories';--> statement-breakpoint
-- New categories. Empty ones show an honest "ask us" message in the shop.
INSERT INTO "categories" ("slug", "name", "description", "sort_order", "kind") VALUES
  ('tablets', 'Tablets', 'iPads and Android tablets', 36, 'tablet'),
  ('monitors', 'Monitors', 'Screens for work, study and gaming', 38, 'monitor'),
  ('phone-accessories', 'Phone accessories', 'Chargers, cases, earphones and more', 42, 'accessory'),
  ('networking', 'Networking equipment', 'Routers, switches, MiFi and cables', 45, 'networking'),
  ('other-electronics', 'Other electronics', 'Everything else we stock', 50, 'other')
ON CONFLICT ("slug") DO NOTHING;
