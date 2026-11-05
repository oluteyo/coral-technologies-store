ALTER TABLE "products" ALTER COLUMN "condition" DROP NOT NULL;--> statement-breakpoint
-- The shop moved: new address shown in the header, footer, contact page and WhatsApp messages.
UPDATE "store_settings" SET "address_building" = 'Mithoo Business Centre', "address_floor" = 'Second Floor', "address_shop" = 'Shop S17', "updated_at" = now();
