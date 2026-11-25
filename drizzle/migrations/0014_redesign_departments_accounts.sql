-- Redesign: the shop has exactly eight departments (Laptops, Smartphones,
-- Accessories, TVs, Monitors, Desktop computers, All-in-One computers,
-- Sound bars). Adds the All-in-One kind and category, hides the networking,
-- tablets and other-electronics categories (nothing is deleted; they can be
-- switched back on), adds editable homepage hero settings, and adds optional
-- customer accounts with saved addresses and a wishlist, kept apart from
-- staff accounts.
CREATE TABLE "customer_accounts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" uuid NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp with time zone,
	"refresh_token_expires_at" timestamp with time zone,
	"scope" text,
	"password" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "customer_addresses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"label" text NOT NULL,
	"county" text NOT NULL,
	"town" text NOT NULL,
	"area" text NOT NULL,
	"building" text,
	"directions" text,
	"is_default" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "customer_addresses_label_length" CHECK (char_length("customer_addresses"."label") BETWEEN 1 AND 40)
);
--> statement-breakpoint
CREATE TABLE "customer_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"token" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" uuid NOT NULL,
	CONSTRAINT "customer_sessions_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "customer_users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"phone" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "customer_users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "customer_verifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "wishlist_items" (
	"user_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "wishlist_items_user_id_product_id_pk" PRIMARY KEY("user_id","product_id")
);
--> statement-breakpoint
ALTER TABLE "categories" DROP CONSTRAINT "categories_kind_valid";--> statement-breakpoint
ALTER TABLE "store_settings" ADD COLUMN "hero_title" text;--> statement-breakpoint
ALTER TABLE "store_settings" ADD COLUMN "hero_text" text;--> statement-breakpoint
ALTER TABLE "store_settings" ADD COLUMN "hero_image_public_id" text;--> statement-breakpoint
ALTER TABLE "store_settings" ADD COLUMN "hero_image_alt" text;--> statement-breakpoint
ALTER TABLE "store_settings" ADD COLUMN "hero_primary_label" text;--> statement-breakpoint
ALTER TABLE "store_settings" ADD COLUMN "hero_primary_href" text;--> statement-breakpoint
ALTER TABLE "store_settings" ADD COLUMN "hero_secondary_label" text;--> statement-breakpoint
ALTER TABLE "store_settings" ADD COLUMN "hero_secondary_href" text;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "account_id" uuid;--> statement-breakpoint
ALTER TABLE "customer_accounts" ADD CONSTRAINT "customer_accounts_user_id_customer_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."customer_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "customer_addresses" ADD CONSTRAINT "customer_addresses_user_id_customer_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."customer_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "customer_sessions" ADD CONSTRAINT "customer_sessions_user_id_customer_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."customer_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wishlist_items" ADD CONSTRAINT "wishlist_items_user_id_customer_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."customer_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wishlist_items" ADD CONSTRAINT "wishlist_items_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "customer_accounts_user_idx" ON "customer_accounts" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "customer_addresses_user_idx" ON "customer_addresses" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "customer_sessions_user_idx" ON "customer_sessions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "wishlist_items_product_idx" ON "wishlist_items" USING btree ("product_id");--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_account_id_customer_users_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."customer_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "orders_account_created_idx" ON "orders" USING btree ("account_id","created_at");--> statement-breakpoint
ALTER TABLE "store_settings" ADD CONSTRAINT "store_settings_hero_links_internal" CHECK (coalesce("store_settings"."hero_primary_href", '/') ~ '^/([^/\\]|$)' AND coalesce("store_settings"."hero_secondary_href", '/') ~ '^/([^/\\]|$)');--> statement-breakpoint
ALTER TABLE "categories" ADD CONSTRAINT "categories_kind_valid" CHECK ("categories"."kind" IN ('laptop', 'phone', 'desktop', 'aio', 'tablet', 'monitor', 'tv', 'audio', 'accessory', 'networking', 'other'));--> statement-breakpoint
INSERT INTO "categories" ("slug", "name", "description", "sort_order", "kind") VALUES
  ('all-in-one', 'All-in-One computers', 'HP, Dell, Lenovo and Apple iMac all-in-one computers', 32, 'aio')
ON CONFLICT ("slug") DO NOTHING;--> statement-breakpoint
UPDATE "categories" SET "is_active" = false, "updated_at" = now()
  WHERE "slug" IN ('networking', 'tablets', 'other-electronics');
