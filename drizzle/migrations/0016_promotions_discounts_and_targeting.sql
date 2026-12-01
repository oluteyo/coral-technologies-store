CREATE TABLE "promotion_products" (
	"promotion_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	CONSTRAINT "promotion_products_promotion_id_product_id_pk" PRIMARY KEY("promotion_id","product_id")
);
--> statement-breakpoint
ALTER TABLE "promotions" ADD COLUMN "discount_type" text;--> statement-breakpoint
ALTER TABLE "promotions" ADD COLUMN "discount_value" integer;--> statement-breakpoint
ALTER TABLE "promotions" ADD COLUMN "scope" text DEFAULT 'site' NOT NULL;--> statement-breakpoint
ALTER TABLE "promotions" ADD COLUMN "category_id" uuid;--> statement-breakpoint
ALTER TABLE "promotion_products" ADD CONSTRAINT "promotion_products_promotion_id_promotions_id_fk" FOREIGN KEY ("promotion_id") REFERENCES "public"."promotions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "promotion_products" ADD CONSTRAINT "promotion_products_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "promotion_products_product_idx" ON "promotion_products" USING btree ("product_id");--> statement-breakpoint
ALTER TABLE "promotions" ADD CONSTRAINT "promotions_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "promotions" ADD CONSTRAINT "promotions_scope_valid" CHECK ("promotions"."scope" IN ('site', 'category', 'products'));--> statement-breakpoint
ALTER TABLE "promotions" ADD CONSTRAINT "promotions_scope_category" CHECK ("promotions"."scope" <> 'category' OR "promotions"."category_id" IS NOT NULL);--> statement-breakpoint
ALTER TABLE "promotions" ADD CONSTRAINT "promotions_discount_type_valid" CHECK ("promotions"."discount_type" IS NULL OR "promotions"."discount_type" IN ('percentage', 'fixed_amount'));--> statement-breakpoint
ALTER TABLE "promotions" ADD CONSTRAINT "promotions_discount_paired" CHECK (("promotions"."discount_type" IS NULL) = ("promotions"."discount_value" IS NULL));--> statement-breakpoint
ALTER TABLE "promotions" ADD CONSTRAINT "promotions_discount_value_positive" CHECK ("promotions"."discount_value" IS NULL OR "promotions"."discount_value" > 0);--> statement-breakpoint
ALTER TABLE "promotions" ADD CONSTRAINT "promotions_discount_percentage_range" CHECK ("promotions"."discount_type" <> 'percentage' OR "promotions"."discount_value" <= 100);