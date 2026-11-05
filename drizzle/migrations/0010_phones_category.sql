-- Phones get their own section (/phones). Data only; no table changes.
-- Sort order 35 puts Phones after Desktop computers and before Accessories.
INSERT INTO categories (slug, name, description, sort_order)
VALUES ('phones', 'Phones', 'Smartphones from the brands Kenyans trust', 35)
ON CONFLICT (slug) DO NOTHING;
