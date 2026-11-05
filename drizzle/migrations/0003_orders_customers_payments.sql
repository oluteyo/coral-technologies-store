CREATE TYPE "public"."fulfilment_method" AS ENUM('delivery', 'collection');--> statement-breakpoint
CREATE TYPE "public"."order_status" AS ENUM('pending', 'confirmed', 'processing', 'shipped', 'completed', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."payment_method" AS ENUM('mpesa', 'cash', 'bank_transfer', 'card', 'other');--> statement-breakpoint
CREATE TYPE "public"."payment_record_status" AS ENUM('initiated', 'succeeded', 'failed', 'cancelled', 'reversed');--> statement-breakpoint
CREATE TYPE "public"."payment_status" AS ENUM('unpaid', 'pending', 'paid', 'partially_paid', 'refunded', 'failed');--> statement-breakpoint
CREATE TABLE "customers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"full_name" text NOT NULL,
	"phone" text NOT NULL,
	"email" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "customers_phone_unique" UNIQUE("phone"),
	CONSTRAINT "customers_phone_format" CHECK ("customers"."phone" ~ '^254[17][0-9]{8}$')
);
--> statement-breakpoint
CREATE TABLE "order_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_id" uuid NOT NULL,
	"product_id" uuid,
	"product_name" text NOT NULL,
	"product_slug" text NOT NULL,
	"unit_price_kes" integer NOT NULL,
	"quantity" integer NOT NULL,
	"line_total_kes" integer NOT NULL,
	"position" integer NOT NULL,
	CONSTRAINT "order_items_quantity_range" CHECK ("order_items"."quantity" BETWEEN 1 AND 10),
	CONSTRAINT "order_items_price_positive" CHECK ("order_items"."unit_price_kes" > 0),
	CONSTRAINT "order_items_line_total" CHECK ("order_items"."line_total_kes" = "order_items"."unit_price_kes" * "order_items"."quantity")
);
--> statement-breakpoint
CREATE TABLE "orders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reference" text NOT NULL,
	"access_token_hash" text NOT NULL,
	"customer_id" uuid NOT NULL,
	"customer_name" text NOT NULL,
	"customer_phone" text NOT NULL,
	"customer_email" text,
	"fulfilment_method" "fulfilment_method" NOT NULL,
	"delivery_location" text,
	"instructions" text,
	"subtotal_kes" integer NOT NULL,
	"delivery_fee_kes" integer NOT NULL,
	"total_kes" integer NOT NULL,
	"status" "order_status" DEFAULT 'pending' NOT NULL,
	"payment_status" "payment_status" DEFAULT 'unpaid' NOT NULL,
	"staff_notes" text,
	"client_ip_hash" text,
	"confirmed_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	"cancelled_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "orders_reference_unique" UNIQUE("reference"),
	CONSTRAINT "orders_access_token_hash_unique" UNIQUE("access_token_hash"),
	CONSTRAINT "orders_reference_format" CHECK ("orders"."reference" ~ '^CT-[2-9A-HJ-NP-Z]{6}$'),
	CONSTRAINT "orders_amounts_non_negative" CHECK ("orders"."subtotal_kes" > 0 AND "orders"."delivery_fee_kes" >= 0),
	CONSTRAINT "orders_total_matches" CHECK ("orders"."total_kes" = "orders"."subtotal_kes" + "orders"."delivery_fee_kes"),
	CONSTRAINT "orders_delivery_needs_location" CHECK ("orders"."fulfilment_method" = 'collection' OR length(trim(coalesce("orders"."delivery_location", ''))) > 0),
	CONSTRAINT "orders_collection_free" CHECK ("orders"."fulfilment_method" = 'delivery' OR "orders"."delivery_fee_kes" = 0)
);
--> statement-breakpoint
CREATE TABLE "payments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_id" uuid NOT NULL,
	"method" "payment_method" NOT NULL,
	"status" "payment_record_status" DEFAULT 'initiated' NOT NULL,
	"amount_kes" integer NOT NULL,
	"payer_phone" text,
	"provider_reference" text,
	"merchant_request_id" text,
	"checkout_request_id" text,
	"raw_callback" jsonb,
	"failure_reason" text,
	"recorded_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "payments_amount_positive" CHECK ("payments"."amount_kes" > 0)
);
--> statement-breakpoint
ALTER TABLE "store_settings" ADD COLUMN "delivery_fee_kes" integer DEFAULT 550 NOT NULL;--> statement-breakpoint
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "order_items_position_uq" ON "order_items" USING btree ("order_id","position");--> statement-breakpoint
CREATE INDEX "order_items_product_idx" ON "order_items" USING btree ("product_id");--> statement-breakpoint
CREATE INDEX "orders_status_created_idx" ON "orders" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "orders_customer_idx" ON "orders" USING btree ("customer_id");--> statement-breakpoint
CREATE INDEX "orders_phone_created_idx" ON "orders" USING btree ("customer_phone","created_at");--> statement-breakpoint
CREATE INDEX "orders_ip_created_idx" ON "orders" USING btree ("client_ip_hash","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "payments_provider_reference_uq" ON "payments" USING btree ("method","provider_reference");--> statement-breakpoint
CREATE UNIQUE INDEX "payments_checkout_request_uq" ON "payments" USING btree ("checkout_request_id");--> statement-breakpoint
CREATE INDEX "payments_order_idx" ON "payments" USING btree ("order_id");--> statement-breakpoint
ALTER TABLE "store_settings" ADD CONSTRAINT "store_settings_delivery_fee_non_negative" CHECK ("store_settings"."delivery_fee_kes" >= 0);