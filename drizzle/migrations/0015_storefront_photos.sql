-- Storefront photos: homepage banner slides and seasonal promotions get an
-- optional photo and a placement; each department gets a tile photo.
-- Only adds columns and a table; nothing is removed.
CREATE TABLE "department_media" (
	"slug" text PRIMARY KEY NOT NULL,
	"image_public_id" text NOT NULL,
	"image_alt" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "department_media_slug_valid" CHECK ("department_media"."slug" IN ('laptops', 'smartphones', 'accessories', 'tvs', 'monitors', 'desktops', 'all-in-one', 'sound-bars'))
);
--> statement-breakpoint
ALTER TABLE "promotions" ADD COLUMN "placement" text DEFAULT 'strip' NOT NULL;--> statement-breakpoint
ALTER TABLE "promotions" ADD COLUMN "image_public_id" text;--> statement-breakpoint
ALTER TABLE "promotions" ADD COLUMN "image_alt" text;--> statement-breakpoint
ALTER TABLE "promotions" ADD CONSTRAINT "promotions_placement_valid" CHECK ("promotions"."placement" IN ('hero', 'strip'));