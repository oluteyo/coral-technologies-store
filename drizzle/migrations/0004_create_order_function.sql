-- Hand-written migration: the only way an order is created.
--
-- The website sends product IDs and quantities, never prices. This function
-- reads the real prices, stock and delivery fee from the database, checks
-- every rule, and writes the customer, order and items in one transaction:
-- either everything is saved or nothing is.
--
-- Errors are raised as "coral:<code>[:details]" so the app can show a
-- clear message without exposing database internals.
--
-- Stock is NOT reduced here. It is reduced when staff confirm the order
-- (Stage 5), so unsent WhatsApp orders never hide stock that is still on
-- the shelf.

-- The shop's settings row must exist (it holds the delivery fee). Existing
-- databases already have it; a fresh one gets Coral's details.
INSERT INTO store_settings
  (store_name, tagline, phone_display, phone_e164, whatsapp_number,
   address_building, address_floor, address_shop, delivery_fee_kes)
VALUES
  ('Coral Technologies', 'Dealers in Dell, HP and Lenovo laptops', '0714 596 891',
   '+254714596891', '254714596891', 'Mithoo Mall', '2nd Floor', 'Shop 5', 550)
ON CONFLICT (singleton) DO NOTHING;
--> statement-breakpoint
CREATE FUNCTION create_order(
  p_reference text,
  p_access_token_hash text,
  p_full_name text,
  p_phone text,
  p_email text,
  p_fulfilment fulfilment_method,
  p_delivery_location text,
  p_instructions text,
  p_items jsonb,
  p_expected_total_kes integer,
  p_allow_samples boolean,
  p_client_ip_hash text
)
RETURNS TABLE (order_id uuid, order_reference text, order_total_kes integer)
LANGUAGE plpgsql
AS $$
DECLARE
  v_count integer;
  v_item jsonb;
  v_qty integer;
  v_product products%ROWTYPE;
  v_lines jsonb := '[]'::jsonb;
  v_subtotal integer := 0;
  v_fee integer := 0;
  v_total integer;
  v_customer_id uuid;
  v_order_id uuid;
  v_location text := nullif(trim(coalesce(p_delivery_location, '')), '');
BEGIN
  -- 1. Customer details (the app validates first; this is the last line of defence).
  IF length(trim(coalesce(p_full_name, ''))) NOT BETWEEN 2 AND 100
     OR p_phone !~ '^254[17][0-9]{8}$'
     OR length(coalesce(p_email, '')) > 254
     OR length(coalesce(v_location, '')) > 200
     OR length(coalesce(p_instructions, '')) > 500
     OR (p_fulfilment = 'delivery' AND v_location IS NULL) THEN
    RAISE EXCEPTION 'coral:invalid_details';
  END IF;

  -- 2. Cart shape: 1–20 distinct products, 1–10 of each.
  IF jsonb_typeof(p_items) IS DISTINCT FROM 'array'
     OR jsonb_array_length(p_items) NOT BETWEEN 1 AND 20
     OR (SELECT count(DISTINCT e->>'product_id') FROM jsonb_array_elements(p_items) e)
        <> jsonb_array_length(p_items) THEN
    RAISE EXCEPTION 'coral:invalid_cart';
  END IF;

  -- 3. Rate limits per 15 minutes: 5 orders per phone, 20 per network
  --    (mobile networks often share one address among many customers).
  SELECT count(*) INTO v_count FROM orders
   WHERE customer_phone = p_phone AND created_at > now() - interval '15 minutes';
  IF v_count >= 5 THEN RAISE EXCEPTION 'coral:rate_limited'; END IF;

  IF p_client_ip_hash IS NOT NULL THEN
    SELECT count(*) INTO v_count FROM orders
     WHERE client_ip_hash = p_client_ip_hash AND created_at > now() - interval '15 minutes';
    IF v_count >= 20 THEN RAISE EXCEPTION 'coral:rate_limited'; END IF;
  END IF;

  -- 4. Every product: must be on sale, in stock in the quantity asked for.
  --    FOR SHARE stops the price changing while this order is written.
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items) LOOP
    v_qty := (v_item->>'quantity')::integer;
    IF v_qty IS NULL OR v_qty NOT BETWEEN 1 AND 10 THEN
      RAISE EXCEPTION 'coral:invalid_cart';
    END IF;

    SELECT p.* INTO v_product
      FROM products p
      JOIN categories c ON c.id = p.category_id
     WHERE p.id = (v_item->>'product_id')::uuid
       AND p.is_published
       AND c.is_active
       AND (p_allow_samples OR NOT p.is_sample)
       FOR SHARE OF p;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'coral:unavailable:%', v_item->>'product_id';
    END IF;
    IF v_product.stock_quantity < v_qty THEN
      RAISE EXCEPTION 'coral:insufficient_stock:%:%', v_product.id, v_product.stock_quantity;
    END IF;

    v_subtotal := v_subtotal + v_product.price_kes * v_qty;
    v_lines := v_lines || jsonb_build_object(
      'id', v_product.id, 'name', v_product.name, 'slug', v_product.slug,
      'price', v_product.price_kes, 'qty', v_qty);
  END LOOP;

  -- 5. Delivery fee comes from the shop settings, never from the browser.
  IF p_fulfilment = 'delivery' THEN
    SELECT delivery_fee_kes INTO v_fee FROM store_settings LIMIT 1;
    IF v_fee IS NULL THEN
      -- Never guess a price: refuse rather than deliver for free.
      RAISE EXCEPTION 'coral:store_not_configured';
    END IF;
  END IF;
  v_total := v_subtotal + v_fee;

  -- 6. If prices changed since the customer reviewed the order, stop and
  --    let them see the new total before placing it.
  IF p_expected_total_kes IS NOT NULL AND p_expected_total_kes <> v_total THEN
    RAISE EXCEPTION 'coral:price_changed:%', v_total;
  END IF;

  -- 7. Save customer, order and items.
  INSERT INTO customers (full_name, phone, email)
  VALUES (trim(p_full_name), p_phone, nullif(trim(coalesce(p_email, '')), ''))
  ON CONFLICT (phone) DO UPDATE
     SET full_name = EXCLUDED.full_name,
         email = coalesce(EXCLUDED.email, customers.email),
         updated_at = now()
  RETURNING id INTO v_customer_id;

  INSERT INTO orders (
    reference, access_token_hash, customer_id, customer_name, customer_phone,
    customer_email, fulfilment_method, delivery_location, instructions,
    subtotal_kes, delivery_fee_kes, total_kes, client_ip_hash)
  VALUES (
    p_reference, p_access_token_hash, v_customer_id, trim(p_full_name), p_phone,
    nullif(trim(coalesce(p_email, '')), ''), p_fulfilment,
    CASE WHEN p_fulfilment = 'delivery' THEN v_location END,
    nullif(trim(coalesce(p_instructions, '')), ''),
    v_subtotal, v_fee, v_total, p_client_ip_hash)
  RETURNING id INTO v_order_id;

  INSERT INTO order_items (
    order_id, product_id, product_name, product_slug,
    unit_price_kes, quantity, line_total_kes, position)
  SELECT v_order_id, (l->>'id')::uuid, l->>'name', l->>'slug',
         (l->>'price')::integer, (l->>'qty')::integer,
         (l->>'price')::integer * (l->>'qty')::integer, (ord - 1)::integer
    FROM jsonb_array_elements(v_lines) WITH ORDINALITY AS t(l, ord);

  RETURN QUERY SELECT v_order_id, p_reference, v_total;
END;
$$;
