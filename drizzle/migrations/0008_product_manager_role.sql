-- Hand-written migration: adds the "Product manager" role.
-- Product managers can do everything Staff can, plus add and edit products,
-- prices and photos (the app checks this; the database only checks the name).
ALTER TABLE users DROP CONSTRAINT users_role_valid;
--> statement-breakpoint
ALTER TABLE users ADD CONSTRAINT users_role_valid CHECK (role IN ('owner', 'product_manager', 'staff'));
