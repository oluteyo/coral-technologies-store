-- Hand-written migration: rules Drizzle's schema files cannot express.

-- 1. Stock is derived from the inventory movement log.
--    Inserting a movement adjusts products.stock_quantity in the same
--    transaction. If the result would be negative, the products CHECK
--    constraint fails and the whole insert is rolled back.
CREATE FUNCTION apply_inventory_movement() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  UPDATE products
     SET stock_quantity = stock_quantity + NEW.quantity_change,
         updated_at = now()
   WHERE id = NEW.product_id;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER inventory_movements_apply
AFTER INSERT ON inventory_movements
FOR EACH ROW EXECUTE FUNCTION apply_inventory_movement();
--> statement-breakpoint

-- 2. The movement log is append-only: history cannot be rewritten.
--    Mistakes are corrected with a new "adjustment" movement.
CREATE FUNCTION reject_inventory_history_change() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'inventory_movements is append-only; record an adjustment instead';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER inventory_movements_append_only
BEFORE UPDATE OR DELETE ON inventory_movements
FOR EACH ROW EXECUTE FUNCTION reject_inventory_history_change();
--> statement-breakpoint

-- 3. The shop's real categories. Slugs match the URLs already live.
INSERT INTO categories (slug, name, description, sort_order) VALUES
  ('business-laptops', 'Business laptops', 'Reliable machines for office work, study and travel', 10),
  ('gaming-laptops', 'Gaming laptops', 'Dedicated graphics and fast displays', 20),
  ('desktops', 'Desktop computers', 'Towers and all-in-ones for home and office', 30),
  ('accessories', 'Accessories', 'Chargers, bags, mice, keyboards and more', 40);
