-- SAMPLE DATA FOR THE PREVIEW DATABASE ONLY (Neon branch "preview").
-- Never run this against the live database. Every row has is_sample = true,
-- the storefront labels them "Sample listing" and hides them in production.
-- Prices and stock are placeholders for testing filters, not real offers.

WITH c AS (SELECT slug, id FROM categories)
INSERT INTO products
  (slug, name, brand, model, category_id, description, condition, warranty,
   price_kes, compare_at_price_kes, processor, ram_gb, storage_gb, storage_type,
   graphics, display, operating_system, is_published, is_featured, featured_rank, is_sample)
VALUES
  ('sample-hp-elitebook-840-g6', 'HP EliteBook 840 G6', 'HP', 'EliteBook 840 G6',
   (SELECT id FROM c WHERE slug = 'business-laptops'),
   'Sample listing for testing, not for sale. Slim 14-inch business laptop with backlit keyboard.',
   'ex_uk', 'Sample warranty text', 42000, 46000, 'Intel Core i5-8365U', 8, 256, 'SSD',
   'Intel UHD Graphics 620', '14" Full HD', 'Windows 11 Pro', true, true, 10, true),

  ('sample-dell-latitude-5410', 'Dell Latitude 5410', 'Dell', 'Latitude 5410',
   (SELECT id FROM c WHERE slug = 'business-laptops'),
   'Sample listing for testing, not for sale. Durable 14-inch laptop for office work.',
   'refurbished', 'Sample warranty text', 38500, NULL, 'Intel Core i5-10310U', 8, 256, 'SSD',
   'Intel UHD Graphics', '14" Full HD', 'Windows 11 Pro', true, true, 20, true),

  ('sample-lenovo-thinkpad-t14-gen2', 'Lenovo ThinkPad T14 Gen 2', 'Lenovo', 'ThinkPad T14 Gen 2',
   (SELECT id FROM c WHERE slug = 'business-laptops'),
   'Sample listing for testing, not for sale. ThinkPad keyboard and TrackPoint.',
   'ex_uk', 'Sample warranty text', 55000, NULL, 'Intel Core i7-1165G7', 16, 512, 'SSD',
   'Intel Iris Xe Graphics', '14" Full HD', 'Windows 11 Pro', true, true, 30, true),

  ('sample-hp-probook-450-g9', 'HP ProBook 450 G9', 'HP', 'ProBook 450 G9',
   (SELECT id FROM c WHERE slug = 'business-laptops'),
   'Sample listing for testing, not for sale. 15.6-inch laptop with numeric keypad.',
   'brand_new', 'Sample warranty text', 89000, NULL, 'Intel Core i7-1255U', 16, 512, 'SSD',
   'Intel Iris Xe Graphics', '15.6" Full HD', 'Windows 11 Pro', true, false, 1000, true),

  ('sample-dell-latitude-7490', 'Dell Latitude 7490', 'Dell', 'Latitude 7490',
   (SELECT id FROM c WHERE slug = 'business-laptops'),
   'Sample listing for testing, not for sale. This one is out of stock to test availability.',
   'ex_uk', 'Sample warranty text', 33000, NULL, 'Intel Core i5-8350U', 8, 256, 'SSD',
   'Intel UHD Graphics 620', '14" Full HD', 'Windows 10 Pro', true, false, 1000, true),

  ('sample-lenovo-legion-5', 'Lenovo Legion 5', 'Lenovo', 'Legion 5 15ACH6H',
   (SELECT id FROM c WHERE slug = 'gaming-laptops'),
   'Sample listing for testing, not for sale. Gaming laptop with dedicated graphics.',
   'refurbished', 'Sample warranty text', 118000, 128000, 'AMD Ryzen 7 5800H', 16, 512, 'SSD',
   'NVIDIA GeForce RTX 3060 6GB', '15.6" 165Hz', 'Windows 11 Home', true, true, 40, true),

  ('sample-hp-victus-15', 'HP Victus 15', 'HP', 'Victus 15-fa0',
   (SELECT id FROM c WHERE slug = 'gaming-laptops'),
   'Sample listing for testing, not for sale. Entry gaming laptop.',
   'brand_new', 'Sample warranty text', 105000, NULL, 'Intel Core i5-12450H', 8, 512, 'SSD',
   'NVIDIA GeForce RTX 3050 4GB', '15.6" 144Hz', 'Windows 11 Home', true, false, 1000, true),

  ('sample-dell-optiplex-7070-sff', 'Dell OptiPlex 7070 SFF', 'Dell', 'OptiPlex 7070',
   (SELECT id FROM c WHERE slug = 'desktops'),
   'Sample listing for testing, not for sale. Small form factor office desktop.',
   'refurbished', 'Sample warranty text', 29000, NULL, 'Intel Core i5-9500', 8, 256, 'SSD',
   'Intel UHD Graphics 630', NULL, 'Windows 11 Pro', true, false, 1000, true),

  ('sample-hp-65w-usb-c-charger', 'HP 65W USB-C charger', 'HP', '65W USB-C',
   (SELECT id FROM c WHERE slug = 'accessories'),
   'Sample listing for testing, not for sale. USB-C laptop charger.',
   'brand_new', 'Sample warranty text', 3500, NULL, NULL, NULL, NULL, NULL,
   NULL, NULL, NULL, true, false, 1000, true),

  ('sample-lenovo-wireless-mouse', 'Lenovo wireless mouse', 'Lenovo', '300 Wireless',
   (SELECT id FROM c WHERE slug = 'accessories'),
   'Sample listing for testing, not for sale. Compact wireless mouse.',
   'brand_new', 'Sample warranty text', 1200, 1500, NULL, NULL, NULL, NULL,
   NULL, NULL, NULL, true, false, 1000, true);

-- Extra specifications (flexible label/value pairs).
INSERT INTO product_specifications (product_id, label, value, position)
SELECT p.id, s.label, s.value, s.position
FROM products p
JOIN (VALUES
  ('sample-hp-elitebook-840-g6', 'Battery', 'Sample: about 6 hours', 1),
  ('sample-hp-elitebook-840-g6', 'Keyboard', 'Backlit', 2),
  ('sample-hp-elitebook-840-g6', 'Weight', '1.48 kg', 3),
  ('sample-lenovo-legion-5', 'Refresh rate', '165 Hz', 1),
  ('sample-lenovo-legion-5', 'Keyboard', 'RGB backlit', 2),
  ('sample-hp-65w-usb-c-charger', 'Output', '65 W', 1),
  ('sample-hp-65w-usb-c-charger', 'Connector', 'USB-C', 2),
  ('sample-lenovo-wireless-mouse', 'Connection', '2.4 GHz USB receiver', 1)
) AS s(slug, label, value, position) ON p.slug = s.slug;

-- Stock is only ever set through inventory movements.
INSERT INTO inventory_movements (product_id, quantity_change, reason, note)
SELECT p.id, s.qty, 'initial_stock', 'Sample stock for preview testing'
FROM products p
JOIN (VALUES
  ('sample-hp-elitebook-840-g6', 6),
  ('sample-dell-latitude-5410', 4),
  ('sample-lenovo-thinkpad-t14-gen2', 2),
  ('sample-hp-probook-450-g9', 3),
  ('sample-lenovo-legion-5', 1),
  ('sample-hp-victus-15', 2),
  ('sample-dell-optiplex-7070-sff', 5),
  ('sample-hp-65w-usb-c-charger', 12),
  ('sample-lenovo-wireless-mouse', 20)
) AS s(slug, qty) ON p.slug = s.slug;
-- sample-dell-latitude-7490 deliberately has no stock.
