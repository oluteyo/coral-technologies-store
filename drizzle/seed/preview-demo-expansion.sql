-- Preview-only demo inventory expansion (Phase 5 of the master redesign spec).
--
-- Adds real, correctly brand/model-matched product photography (sourced and
-- uploaded to Cloudinary at coral/products/<slug>, see the audit report) for
-- 16 existing sample products that previously had none, reconciles the
-- Lenovo Legion 5 sample's spec to match the exact SKU of its sourced photo,
-- and inserts 25 new is_sample=true demo products so every one of the 8
-- mandatory categories (Laptops, Smartphones, Accessories, TVs, Monitors,
-- Desktop Computers, All-in-One Computers, Sound Bars) has at least 5 demo
-- products with real images.
--
-- IDEMPOTENT: safe to re-run. Products upsert on slug; images and opening
-- stock movements are only inserted when the product doesn't already have
-- them, so re-running never creates duplicates.
--
-- SCOPE: run this ONLY against the Neon "preview" branch (the Cloudinary
-- sandbox/demo database wired to every Vercel preview deployment). Never
-- run it against "main" / production.

begin;

-- =========================================================================
-- PART A — images for the 16 existing sample products that had none
-- =========================================================================

insert into product_images (product_id, cloudinary_public_id, alt, width, height, position)
select p.id, img.public_id, p.name, img.w, img.h, 0
from products p
join (values
  ('sample-hp-65w-usb-c-charger',      'coral/products/sample-hp-65w-usb-c-charger',      573,  430),
  ('sample-lenovo-wireless-mouse',     'coral/products/sample-lenovo-wireless-mouse',      999,  1007),
  ('sample-hp-proone-440-g6',          'coral/products/sample-hp-proone-440-g6',           820,  684),
  ('sample-dell-latitude-5410',        'coral/products/sample-dell-latitude-5410',         630,  402),
  ('sample-dell-latitude-7490',        'coral/products/sample-dell-latitude-7490',         504,  350),
  ('sample-hp-elitebook-840-g6',       'coral/products/sample-hp-elitebook-840-g6',        2400, 1800),
  ('sample-lenovo-thinkpad-t14-gen2',  'coral/products/sample-lenovo-thinkpad-t14-gen2',   725,  515),
  ('sample-dell-optiplex-7070-sff',    'coral/products/sample-dell-optiplex-7070-sff',     1000, 1000),
  ('sample-hp-victus-15',              'coral/products/sample-hp-victus-15',               900,  845),
  ('sample-lenovo-legion-5',           'coral/products/sample-lenovo-legion-5',            4126, 4126),
  ('sample-dell-p2422h',               'coral/products/sample-dell-p2422h',                808,  804),
  ('sample-iphone-13-128gb',           'coral/products/sample-iphone-13-128gb',            160,  212),
  ('sample-samsung-galaxy-a55',        'coral/products/sample-samsung-galaxy-a55',         710,  614),
  ('sample-samsung-hw-b550',           'coral/products/sample-samsung-hw-b550',            1000, 563),
  ('sample-hisense-43-a4',             'coral/products/sample-hisense-43-a4',              500,  500),
  ('sample-samsung-55-cu7000',         'coral/products/sample-samsung-55-cu7000',          1300, 843)
) as img(slug, public_id, w, h) on img.slug = p.slug
where not exists (select 1 from product_images pi where pi.product_id = p.id);

-- =========================================================================
-- PART B — reconcile Lenovo Legion 5 spec to match its sourced photo
-- (a real Walmart listing for SKU 82JU00N5US: Ryzen 5 5600H / 8GB / RTX 3060)
-- =========================================================================

update products set
  model = 'Legion 5 82JU00N5US',
  processor = 'AMD Ryzen 5 5600H',
  ram_gb = 8,
  storage_gb = 512,
  storage_type = 'SSD',
  graphics = 'NVIDIA RTX 3060',
  operating_system = 'Windows 11 Home',
  attributes = '{
    "useType": ["Gaming"],
    "processorBrand": "AMD", "processorFamily": "Ryzen 5", "generation": null,
    "cores": 6, "threads": 12, "maxClock": "4.2GHz",
    "ramType": "DDR4", "ramSpeed": "3200MHz", "ramSlots": "2", "maxRamGb": 32,
    "storageSlots": "1 free M.2 slot",
    "graphicsKind": "Dedicated", "gpuMaker": "NVIDIA", "graphicsType": "NVIDIA RTX", "vramGb": 6, "tgpW": 60,
    "screenSize": "15.6", "resolution": "Full HD", "panelType": "IPS", "refreshRate": "120Hz", "touchscreen": false, "convertible": false,
    "keyboardLayout": "Full-size with numpad", "backlitKeyboard": true,
    "batteryLife": "Up to 7 hours", "batteryCondition": "Good (refurbished)", "chargerIncluded": true, "weight": "2.4 kg"
  }'::jsonb,
  updated_at = now()
where slug = 'sample-lenovo-legion-5';

-- =========================================================================
-- PART C — 25 new is_sample demo products
-- =========================================================================

with new_products (slug, name, brand, model, category_slug, description, condition, warranty,
                    price_kes, stock_quantity, processor, ram_gb, storage_gb, storage_type, graphics,
                    operating_system, attrs) as (
values
-- ---- Smartphones (3) ----
('sample-iphone-14-pro', 'Apple iPhone 14 Pro 256GB', 'Apple', 'iPhone 14 Pro', 'phones',
 'Sample listing for testing, not for sale. 6.1-inch Dynamic Island flagship with A16 Bionic.',
 'brand_new'::product_condition, 'Sample warranty text', 145000, 2,
 'Apple A16 Bionic', 6, 256, null, null, 'iOS',
 '{"chipsetMaker":"Apple","cpuDetails":"6-core CPU, 5-core GPU","expandableStorage":"No",
   "screenSize":"6.1","resolution":"1179 x 2556","displayTech":"Super Retina XDR (OLED)","refreshRate":"120Hz",
   "mainCamera":"48MP wide + 12MP ultra-wide + 12MP telephoto","frontCamera":"12MP TrueDepth","videoRecording":"4K video at up to 60 fps",
   "batteryMah":3200,"batteryHealth":100,"chargingSpeed":"20W wired, 15W MagSafe","wirelessCharging":true,
   "colour":"Deep Purple","sim":"Physical SIM + eSIM","network":"5G","biometrics":"Face ID",
   "chargerIncluded":false,"boxIncluded":true}'::jsonb),

('sample-galaxy-s23-ultra', 'Samsung Galaxy S23 Ultra 256GB', 'Samsung', 'Galaxy S23 Ultra', 'phones',
 'Sample listing for testing, not for sale. 200MP camera flagship with S Pen.',
 'brand_new'::product_condition, 'Sample warranty text', 175000, 2,
 'Snapdragon 8 Gen 2 for Galaxy', 8, 256, null, null, 'Android',
 '{"chipsetMaker":"Qualcomm Snapdragon","cpuDetails":"Octa-core, up to 3.36GHz","expandableStorage":"No",
   "screenSize":"6.8","resolution":"1440 x 3088","displayTech":"Dynamic AMOLED 2X","refreshRate":"120Hz",
   "mainCamera":"200MP wide + 12MP ultra-wide + 10MP telephoto (3x) + 10MP telephoto (10x)","frontCamera":"12MP","videoRecording":"8K video at 30 fps",
   "batteryMah":5000,"batteryHealth":100,"chargingSpeed":"45W wired","wirelessCharging":true,
   "colour":"Phantom Black","sim":"Physical SIM + eSIM","network":"5G","biometrics":"Face unlock + fingerprint",
   "chargerIncluded":false,"boxIncluded":true}'::jsonb),

('sample-galaxy-s24-ultra', 'Samsung Galaxy S24 Ultra 256GB', 'Samsung', 'Galaxy S24 Ultra', 'phones',
 'Sample listing for testing, not for sale. Titanium-framed flagship with 5x periscope zoom.',
 'brand_new'::product_condition, 'Sample warranty text', 210000, 1,
 'Snapdragon 8 Gen 3 for Galaxy', 12, 256, null, null, 'Android',
 '{"chipsetMaker":"Qualcomm Snapdragon","cpuDetails":"Octa-core, up to 3.39GHz","expandableStorage":"No",
   "screenSize":"6.8","resolution":"1440 x 3120","displayTech":"Dynamic AMOLED 2X","refreshRate":"120Hz",
   "mainCamera":"200MP wide + 50MP telephoto (5x) + 10MP telephoto (3x) + 12MP ultra-wide","frontCamera":"12MP","videoRecording":"8K video at 30 fps",
   "batteryMah":5000,"batteryHealth":100,"chargingSpeed":"45W wired","wirelessCharging":true,
   "colour":"Titanium Black","sim":"Physical SIM + eSIM","network":"5G","biometrics":"Face unlock + fingerprint",
   "chargerIncluded":false,"boxIncluded":true}'::jsonb),

-- ---- Accessories (3) ----
('sample-logitech-k380-keyboard', 'Logitech K380 Multi-Device Keyboard', 'Logitech', 'K380 Multi-Device', 'accessories',
 'Sample listing for testing, not for sale. Compact Bluetooth keyboard pairing with up to 3 devices.',
 'brand_new'::product_condition, 'Sample warranty text', 3200, 8,
 null, null, null, null, null, null,
 '{"accessoryType":"Keyboard","compatibility":"Windows, macOS, Chrome OS, Android, iOS","connection":"Bluetooth","colour":"White","capacity":"2x AAA batteries, up to 24 months"}'::jsonb),

('sample-jbl-tune-510bt', 'JBL Tune 510BT Wireless Headphones', 'JBL', 'Tune 510BT', 'accessories',
 'Sample listing for testing, not for sale. On-ear Bluetooth headphones with JBL Pure Bass sound.',
 'brand_new'::product_condition, 'Sample warranty text', 4500, 10,
 null, null, null, null, null, null,
 '{"accessoryType":"Headphones","compatibility":"Any Bluetooth 5.0 enabled device","connection":"Bluetooth","colour":"Black","capacity":"Up to 40 hours battery life"}'::jsonb),

('sample-anker-332-usb-c-hub', 'Anker 332 USB-C Hub (5-in-1)', 'Anker', '332 USB-C Hub (5-in-1)', 'accessories',
 'Sample listing for testing, not for sale. Compact 5-in-1 hub with 4K HDMI and pass-through charging.',
 'brand_new'::product_condition, 'Sample warranty text', 5500, 6,
 null, null, null, null, null, null,
 '{"accessoryType":"USB hub","compatibility":"MacBook, Dell XPS, ThinkPad and other USB-C laptops","connection":"USB-C","colour":"Black","capacity":"4K HDMI, 100W pass-through charging, 2x USB-A data"}'::jsonb),

-- ---- TVs (3) ----
('sample-lg-50-uq7570', 'LG 50" UQ7570 4K Smart TV', 'LG', '50UQ7570PUJ', 'tvs',
 'Sample listing for testing, not for sale. 50-inch 4K webOS smart TV.',
 'brand_new'::product_condition, 'Sample warranty text', 58000, 3,
 null, null, null, null, null, null,
 '{"screenSize":"50","resolution":"4K UHD","panelType":"LED","refreshRate":"50/60Hz","hdr":["HDR10","HLG"],
   "smart":true,"smartPlatform":"webOS","digitalTuner":true,"ports":["HDMI","USB","Wi-Fi","Bluetooth"],"hdmiPorts":2,
   "speakerW":20,"wallMount":true,"standIncluded":true}'::jsonb),

('sample-tcl-55-p635', 'TCL 55" P635 4K Google TV', 'TCL', '55P635', 'tvs',
 'Sample listing for testing, not for sale. 55-inch 4K Google TV with HDR10.',
 'brand_new'::product_condition, 'Sample warranty text', 68000, 2,
 null, null, null, null, null, null,
 '{"screenSize":"55","resolution":"4K UHD","panelType":"LED","refreshRate":"50/60Hz","hdr":["HDR10"],
   "smart":true,"smartPlatform":"Google TV","digitalTuner":true,"ports":["HDMI","USB","Wi-Fi","Bluetooth"],"hdmiPorts":3,
   "speakerW":20,"wallMount":true,"standIncluded":true}'::jsonb),

('sample-samsung-43-du7000', 'Samsung 43" DU7000 Crystal UHD Smart TV', 'Samsung', 'UA43DU7000', 'tvs',
 'Sample listing for testing, not for sale. 43-inch Crystal UHD 4K Tizen smart TV.',
 'brand_new'::product_condition, 'Sample warranty text', 45000, 3,
 null, null, null, null, null, null,
 '{"screenSize":"43","resolution":"4K UHD","panelType":"LED","refreshRate":"50/60Hz","hdr":["HDR10","HLG"],
   "smart":true,"smartPlatform":"Tizen","digitalTuner":true,"ports":["HDMI","USB","Wi-Fi","Bluetooth"],"hdmiPorts":3,
   "speakerW":20,"wallMount":true,"standIncluded":true}'::jsonb),

-- ---- Monitors (4) ----
('sample-lg-27mp60g', 'LG 27MP60G-B 27" Monitor', 'LG', '27MP60G-B', 'monitors',
 'Sample listing for testing, not for sale. 27-inch Full HD IPS monitor for everyday office use.',
 'brand_new'::product_condition, 'Sample warranty text', 22000, 4,
 null, null, null, null, null, null,
 '{"monitorUse":["Business"],"aspectRatio":"16:9","screenSize":"27","resolution":"Full HD","refreshRate":"75Hz","panelType":"IPS","ports":["HDMI","VGA"]}'::jsonb),

('sample-samsung-m5-ls27fm500', 'Samsung M5 LS27FM500 27" Smart Monitor', 'Samsung', 'LS27FM500ENXZA', 'monitors',
 'Sample listing for testing, not for sale. 27-inch Full HD VA smart monitor.',
 'brand_new'::product_condition, 'Sample warranty text', 28000, 3,
 null, null, null, null, null, null,
 '{"monitorUse":["Business"],"aspectRatio":"16:9","screenSize":"27","resolution":"Full HD","refreshRate":"60Hz","panelType":"VA","ports":["HDMI"]}'::jsonb),

('sample-asus-tuf-vg27aq', 'ASUS TUF Gaming VG27AQ 27" Monitor', 'ASUS', 'TUF Gaming VG27AQ', 'monitors',
 'Sample listing for testing, not for sale. 27-inch QHD 165Hz IPS gaming monitor.',
 'brand_new'::product_condition, 'Sample warranty text', 42000, 2,
 null, null, null, null, null, null,
 '{"monitorUse":["Gaming"],"aspectRatio":"16:9","screenSize":"27","resolution":"QHD","refreshRate":"165Hz","panelType":"IPS","ports":["HDMI","DisplayPort"]}'::jsonb),

('sample-aoc-24g2', 'AOC 24G2 24" Gaming Monitor', 'AOC', '24G2/BK', 'monitors',
 'Sample listing for testing, not for sale. 23.8-inch Full HD 144Hz IPS gaming monitor.',
 'brand_new'::product_condition, 'Sample warranty text', 26000, 4,
 null, null, null, null, null, null,
 '{"monitorUse":["Gaming"],"aspectRatio":"16:9","screenSize":"23.8","resolution":"Full HD","refreshRate":"144Hz","panelType":"IPS","ports":["HDMI","DisplayPort","VGA"]}'::jsonb),

-- ---- Desktop Computers (4) ----
('sample-hp-prodesk-600-g5-sff', 'HP ProDesk 600 G5 SFF', 'HP', 'ProDesk 600 G5 SFF', 'desktops',
 'Sample listing for testing, not for sale. Compact small form factor business desktop.',
 'refurbished'::product_condition, 'Sample warranty text', 34000, 4,
 'Intel Core i5-9500', 8, 256, 'SSD', 'Intel UHD Graphics 630', 'Windows 10 Pro',
 '{"formFactor":"Small form factor (SFF)","desktopUse":["Business"],
   "processorBrand":"Intel","processorFamily":"Core i5","generation":"9","cores":6,"threads":6,"maxClock":"4.4GHz",
   "ramType":"DDR4","ramSpeed":"2666MHz","ramSlots":"2","maxRamGb":64,"storageSlots":"1x M.2 + 1x 3.5-inch bay",
   "graphicsKind":"Integrated","gpuMaker":"Intel","graphicsType":"Intel UHD"}'::jsonb),

('sample-lenovo-thinkcentre-m720q', 'Lenovo ThinkCentre M720q Tiny', 'Lenovo', 'ThinkCentre M720q Tiny', 'desktops',
 'Sample listing for testing, not for sale. Mini PC form factor desktop for office use.',
 'refurbished'::product_condition, 'Sample warranty text', 31000, 3,
 'Intel Core i5-8500T', 8, 256, 'SSD', 'Intel UHD Graphics 630', 'Windows 10 Pro',
 '{"formFactor":"Mini PC","desktopUse":["Business"],
   "processorBrand":"Intel","processorFamily":"Core i5","generation":"8","cores":6,"threads":6,"maxClock":"3.5GHz",
   "ramType":"DDR4","ramSpeed":"2666MHz","ramSlots":"2","maxRamGb":32,"storageSlots":"1x M.2",
   "graphicsKind":"Integrated","gpuMaker":"Intel","graphicsType":"Intel UHD"}'::jsonb),

('sample-dell-precision-3630', 'Dell Precision 3630 Tower Workstation', 'Dell', 'Precision 3630 Tower', 'desktops',
 'Sample listing for testing, not for sale. Tower workstation for CAD and demanding workloads.',
 'ex_uk'::product_condition, 'Sample warranty text', 45000, 2,
 'Intel Core i5-8500', 8, 1024, 'HDD', 'Intel UHD Graphics 630', 'Windows 10 Pro',
 '{"formFactor":"Workstation","desktopUse":["Workstation"],
   "processorBrand":"Intel","processorFamily":"Core i5","generation":"8","cores":6,"threads":6,"maxClock":"4.1GHz",
   "ramType":"DDR4","ramSpeed":"2666MHz","ramSlots":"4","maxRamGb":64,"storageSlots":"2x 3.5-inch + 1x M.2",
   "graphicsKind":"Integrated","gpuMaker":"Intel","graphicsType":"Intel UHD"}'::jsonb),

('sample-hp-elitedesk-800-g6-sff', 'HP EliteDesk 800 G6 SFF', 'HP', 'EliteDesk 800 G6 SFF', 'desktops',
 'Sample listing for testing, not for sale. Business-grade small form factor desktop.',
 'ex_uk'::product_condition, 'Sample warranty text', 48000, 3,
 'Intel Core i5-10500', 8, 256, 'SSD', 'Intel UHD Graphics 630', 'Windows 10 Pro',
 '{"formFactor":"Small form factor (SFF)","desktopUse":["Business"],
   "processorBrand":"Intel","processorFamily":"Core i5","generation":"10","cores":6,"threads":12,"maxClock":"4.5GHz",
   "ramType":"DDR4","ramSpeed":"2666MHz","ramSlots":"2","maxRamGb":64,"storageSlots":"1x M.2 + 1x 3.5-inch bay",
   "graphicsKind":"Integrated","gpuMaker":"Intel","graphicsType":"Intel UHD"}'::jsonb),

-- ---- All-in-One Computers (4) ----
('sample-imac-24-m1', 'Apple iMac 24" (M1, 2021)', 'Apple', 'iMac 24-inch (M1, 2021)', 'all-in-one',
 'Sample listing for testing, not for sale. 24-inch 4.5K Retina all-in-one in Blue.',
 'brand_new'::product_condition, 'Sample warranty text', 210000, 1,
 'Apple M1', 8, 256, 'SSD', 'Apple 7-core GPU', 'macOS',
 '{"screenSize":"24","resolution":"4.5K Retina","touchscreen":false,
   "processorBrand":"Apple","processorFamily":"Apple M1","cores":8,"threads":8,"maxClock":"3.2GHz",
   "ramType":"Unified memory","maxRamGb":16,
   "graphicsKind":"Integrated","gpuMaker":"Apple","graphicsType":"Apple GPU",
   "webcam":true,"keyboardMouse":true,"operatingSystem":"macOS"}'::jsonb),

('sample-lenovo-ideacentre-aio3i', 'Lenovo IdeaCentre AIO 3i Gen 7 (24, Intel)', 'Lenovo', 'IdeaCentre AIO 3i Gen 7 (24, Intel)', 'all-in-one',
 'Sample listing for testing, not for sale. 24-inch Full HD all-in-one with pop-up webcam.',
 'brand_new'::product_condition, 'Sample warranty text', 95000, 2,
 'Intel Core i5-1235U', 8, 256, 'SSD', 'Intel UHD Graphics', 'Windows 11 Home',
 '{"screenSize":"24","resolution":"Full HD","touchscreen":false,
   "processorBrand":"Intel","processorFamily":"Core i5","generation":"12","cores":10,"threads":12,"maxClock":"4.4GHz",
   "ramType":"DDR4","ramSlots":"2","maxRamGb":32,
   "graphicsKind":"Integrated","gpuMaker":"Intel","graphicsType":"Intel UHD",
   "webcam":true,"keyboardMouse":true,"operatingSystem":"Windows 11 Home"}'::jsonb),

('sample-dell-inspiron-24-5410', 'Dell Inspiron 24 5410 All-in-One', 'Dell', 'Inspiron 24 5410', 'all-in-one',
 'Sample listing for testing, not for sale. 23.8-inch touchscreen all-in-one in White.',
 'ex_uk'::product_condition, 'Sample warranty text', 78000, 2,
 'Intel Core i3-1115G4', 8, 256, 'SSD', 'Intel UHD Graphics', 'Windows 11 Home',
 '{"screenSize":"23.8","resolution":"Full HD","touchscreen":true,
   "processorBrand":"Intel","processorFamily":"Core i3","generation":"11","cores":2,"threads":4,"maxClock":"4.1GHz",
   "ramType":"DDR4","ramSlots":"2","maxRamGb":32,
   "graphicsKind":"Integrated","gpuMaker":"Intel","graphicsType":"Intel UHD",
   "webcam":true,"keyboardMouse":true,"operatingSystem":"Windows 11 Home"}'::jsonb),

('sample-asus-zenaio-24-m5401', 'ASUS Zen AiO 24 M5401', 'ASUS', 'Zen AiO 24 M5401', 'all-in-one',
 'Sample listing for testing, not for sale. 23.8-inch Full HD all-in-one in White with Ryzen 7.',
 'brand_new'::product_condition, 'Sample warranty text', 88000, 2,
 'AMD Ryzen 7 5700U', 8, 512, 'SSD', 'AMD Radeon Graphics', 'Windows 11 Home',
 '{"screenSize":"23.8","resolution":"Full HD","touchscreen":false,
   "processorBrand":"AMD","processorFamily":"Ryzen 7","cores":8,"threads":16,"maxClock":"4.3GHz",
   "ramType":"DDR4","ramSlots":"2","maxRamGb":32,
   "graphicsKind":"Integrated","gpuMaker":"AMD","graphicsType":"AMD Radeon",
   "webcam":true,"keyboardMouse":true,"operatingSystem":"Windows 11 Home"}'::jsonb),

-- ---- Sound Bars (4) ----
('sample-jbl-bar-21-deepbass', 'JBL Bar 2.1 Deep Bass Sound Bar', 'JBL', 'Bar 2.1 Deep Bass', 'sound-bars',
 'Sample listing for testing, not for sale. 2.1-channel sound bar with wireless subwoofer.',
 'brand_new'::product_condition, 'Sample warranty text', 16000, 5,
 null, null, null, null, null, null,
 '{"channels":"2.1","totalPowerW":300,"subwoofer":"Wireless","dolbyAtmos":false,"dtsX":false,
   "connectivity":["HDMI ARC","Optical","Bluetooth","USB"],"remoteIncluded":true,"wallMount":false,"colour":"Black"}'::jsonb),

('sample-lg-se6s', 'LG SE6S Sound Bar', 'LG', 'SE6S', 'sound-bars',
 'Sample listing for testing, not for sale. Dolby Atmos and DTS:X soundbar with wireless connectivity.',
 'brand_new'::product_condition, 'Sample warranty text', 24000, 3,
 null, null, null, null, null, null,
 '{"channels":"3.0","totalPowerW":100,"subwoofer":"Built-in","dolbyAtmos":true,"dtsX":true,
   "connectivity":["HDMI eARC","Optical","Bluetooth","USB","Wi-Fi"],"remoteIncluded":true,"wallMount":true,"colour":"Black"}'::jsonb),

('sample-sony-ht-s400', 'Sony HT-S400 2.1ch Sound Bar', 'Sony', 'HT-S400', 'sound-bars',
 'Sample listing for testing, not for sale. 330W 2.1-channel sound bar with wireless subwoofer.',
 'brand_new'::product_condition, 'Sample warranty text', 19000, 4,
 null, null, null, null, null, null,
 '{"channels":"2.1","totalPowerW":330,"subwoofer":"Wireless","dolbyAtmos":false,"dtsX":false,
   "connectivity":["HDMI ARC","Optical","Bluetooth","USB"],"remoteIncluded":true,"wallMount":false,"colour":"Black"}'::jsonb),

('sample-hisense-hs214', 'Hisense HS214 2.1ch Sound Bar', 'Hisense', 'HS214', 'sound-bars',
 'Sample listing for testing, not for sale. Compact 2.1-channel sound bar with built-in subwoofer.',
 'brand_new'::product_condition, 'Sample warranty text', 13500, 5,
 null, null, null, null, null, null,
 '{"channels":"2.1","totalPowerW":108,"subwoofer":"Built-in","dolbyAtmos":false,"dtsX":false,
   "connectivity":["HDMI ARC","Optical","Bluetooth","USB"],"remoteIncluded":true,"wallMount":false,"colour":"Black"}'::jsonb)

)
insert into products (slug, name, brand, model, category_id, description, condition, warranty,
                       price_kes, stock_quantity, processor, ram_gb, storage_gb, storage_type, graphics,
                       operating_system, is_published, is_sample, attributes)
select np.slug, np.name, np.brand, np.model, c.id, np.description, np.condition, np.warranty,
       np.price_kes, np.stock_quantity, np.processor, np.ram_gb, np.storage_gb, np.storage_type, np.graphics,
       np.operating_system, true, true, np.attrs
from new_products np
join categories c on c.slug = np.category_slug
on conflict (slug) do update set
  name = excluded.name, brand = excluded.brand, model = excluded.model, category_id = excluded.category_id,
  description = excluded.description, condition = excluded.condition, warranty = excluded.warranty,
  price_kes = excluded.price_kes, stock_quantity = excluded.stock_quantity, processor = excluded.processor,
  ram_gb = excluded.ram_gb, storage_gb = excluded.storage_gb, storage_type = excluded.storage_type,
  graphics = excluded.graphics, operating_system = excluded.operating_system,
  is_published = excluded.is_published, is_sample = excluded.is_sample, attributes = excluded.attributes,
  updated_at = now();

-- Images for the 25 new products
insert into product_images (product_id, cloudinary_public_id, alt, width, height, position)
select p.id, img.public_id, p.name, img.w, img.h, 0
from products p
join (values
  ('sample-iphone-14-pro',              'coral/products/sample-iphone-14-pro',              529,  650),
  ('sample-galaxy-s23-ultra',           'coral/products/sample-galaxy-s23-ultra',           636,  650),
  ('sample-galaxy-s24-ultra',           'coral/products/sample-galaxy-s24-ultra',           900,  906),
  ('sample-logitech-k380-keyboard',     'coral/products/sample-logitech-k380-keyboard',     544,  466),
  ('sample-jbl-tune-510bt',             'coral/products/sample-jbl-tune-510bt',             1605, 1605),
  ('sample-anker-332-usb-c-hub',        'coral/products/sample-anker-332-usb-c-hub',        1600, 2000),
  ('sample-lg-50-uq7570',               'coral/products/sample-lg-50-uq7570',               450,  450),
  ('sample-tcl-55-p635',                'coral/products/sample-tcl-55-p635',                1200, 741),
  ('sample-samsung-43-du7000',          'coral/products/sample-samsung-43-du7000',          800,  800),
  ('sample-lg-27mp60g',                 'coral/products/sample-lg-27mp60g',                 450,  450),
  ('sample-samsung-m5-ls27fm500',       'coral/products/sample-samsung-m5-ls27fm500',       1164, 776),
  ('sample-asus-tuf-vg27aq',            'coral/products/sample-asus-tuf-vg27aq',            184,  184),
  ('sample-aoc-24g2',                   'coral/products/sample-aoc-24g2',                   1920, 1920),
  ('sample-hp-prodesk-600-g5-sff',      'coral/products/sample-hp-prodesk-600-g5-sff',      100,  100),
  ('sample-lenovo-thinkcentre-m720q',   'coral/products/sample-lenovo-thinkcentre-m720q',   1280, 960),
  ('sample-dell-precision-3630',        'coral/products/sample-dell-precision-3630',        2400, 1800),
  ('sample-hp-elitedesk-800-g6-sff',    'coral/products/sample-hp-elitedesk-800-g6-sff',    820,  297),
  ('sample-imac-24-m1',                 'coral/products/sample-imac-24-m1',                 980,  784),
  ('sample-lenovo-ideacentre-aio3i',    'coral/products/sample-lenovo-ideacentre-aio3i',    584,  584),
  ('sample-dell-inspiron-24-5410',      'coral/products/sample-dell-inspiron-24-5410',      1499, 1104),
  ('sample-asus-zenaio-24-m5401',       'coral/products/sample-asus-zenaio-24-m5401',       2400, 2400),
  ('sample-jbl-bar-21-deepbass',        'coral/products/sample-jbl-bar-21-deepbass',        1605, 1605),
  ('sample-lg-se6s',                    'coral/products/sample-lg-se6s',                    1600, 1062),
  ('sample-sony-ht-s400',               'coral/products/sample-sony-ht-s400',               2119, 1146),
  ('sample-hisense-hs214',              'coral/products/sample-hisense-hs214',              2057, 1243)
) as img(slug, public_id, w, h) on img.slug = p.slug
where not exists (select 1 from product_images pi where pi.product_id = p.id);

-- Extra "Colour" spec rows for the AIO kind (which has no dedicated colour
-- attribute field in the admin form) so the colour is still visible on the
-- product page's spec table.
insert into product_specifications (product_id, label, value, position)
select p.id, 'Colour', col.colour, 50
from products p
join (values
  ('sample-imac-24-m1', 'Blue'),
  ('sample-lenovo-ideacentre-aio3i', 'Black'),
  ('sample-dell-inspiron-24-5410', 'White'),
  ('sample-asus-zenaio-24-m5401', 'White')
) as col(slug, colour) on col.slug = p.slug
where not exists (
  select 1 from product_specifications ps where ps.product_id = p.id and ps.label = 'Colour'
);

-- Opening stock movements for the 25 new products (idempotent: only once per product)
insert into inventory_movements (product_id, quantity_change, reason, note)
select p.id, p.stock_quantity, 'initial_stock'::inventory_reason, 'Demo inventory seed (preview-demo-expansion.sql)'
from products p
where p.slug in (
  'sample-iphone-14-pro','sample-galaxy-s23-ultra','sample-galaxy-s24-ultra',
  'sample-logitech-k380-keyboard','sample-jbl-tune-510bt','sample-anker-332-usb-c-hub',
  'sample-lg-50-uq7570','sample-tcl-55-p635','sample-samsung-43-du7000',
  'sample-lg-27mp60g','sample-samsung-m5-ls27fm500','sample-asus-tuf-vg27aq','sample-aoc-24g2',
  'sample-hp-prodesk-600-g5-sff','sample-lenovo-thinkcentre-m720q','sample-dell-precision-3630','sample-hp-elitedesk-800-g6-sff',
  'sample-imac-24-m1','sample-lenovo-ideacentre-aio3i','sample-dell-inspiron-24-5410','sample-asus-zenaio-24-m5401',
  'sample-jbl-bar-21-deepbass','sample-lg-se6s','sample-sony-ht-s400','sample-hisense-hs214'
)
and not exists (select 1 from inventory_movements im where im.product_id = p.id);

commit;
