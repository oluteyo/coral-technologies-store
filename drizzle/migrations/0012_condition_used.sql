-- Adds "Used" as a product condition. Existing products are not changed.
ALTER TYPE "public"."product_condition" ADD VALUE IF NOT EXISTS 'used';
