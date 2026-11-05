-- Hand-written migration: admin account rules and the order workflow.
--
-- Order changes go through these functions so the rules hold no matter
-- which screen (or bug) asks for the change. Each runs as one transaction.

-- Staff accounts: only two roles, and emails stored in lower case.
ALTER TABLE users ADD CONSTRAINT users_role_valid CHECK (role IN ('owner', 'staff'));
--> statement-breakpoint
ALTER TABLE users ADD CONSTRAINT users_email_lowercase CHECK (email = lower(email));
--> statement-breakpoint

-- Change an order's status.
--
--   pending    -> confirmed | cancelled
--   confirmed  -> processing | shipped | completed | cancelled
--   processing -> shipped | completed | cancelled
--   shipped    -> completed | cancelled
--   completed, cancelled: final
--
-- Confirming takes the stock (a "sale" movement per item) and fails if any
-- item no longer has enough. Cancelling a confirmed order puts it back.
CREATE FUNCTION transition_order(
  p_order_id uuid,
  p_to order_status,
  p_actor_id text,
  p_actor_name text,
  p_note text
)
RETURNS order_status
LANGUAGE plpgsql
AS $$
DECLARE
  v_order orders%ROWTYPE;
  v_item record;
  v_stock integer;
BEGIN
  -- Lock the order so two staff can't change it at the same moment.
  SELECT * INTO v_order FROM orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'coral:order_not_found'; END IF;

  IF NOT (
       (v_order.status = 'pending'    AND p_to IN ('confirmed', 'cancelled'))
    OR (v_order.status = 'confirmed'  AND p_to IN ('processing', 'shipped', 'completed', 'cancelled'))
    OR (v_order.status = 'processing' AND p_to IN ('shipped', 'completed', 'cancelled'))
    OR (v_order.status = 'shipped'    AND p_to IN ('completed', 'cancelled'))
  ) THEN
    RAISE EXCEPTION 'coral:invalid_transition:%:%', v_order.status, p_to;
  END IF;

  IF p_to = 'confirmed' THEN
    -- Products are locked in a fixed order to avoid deadlocks.
    FOR v_item IN
      SELECT product_id, product_name, quantity FROM order_items
       WHERE order_id = p_order_id ORDER BY product_id
    LOOP
      IF v_item.product_id IS NULL THEN
        RAISE EXCEPTION 'coral:product_removed:%', v_item.product_name;
      END IF;
      SELECT stock_quantity INTO v_stock FROM products WHERE id = v_item.product_id FOR UPDATE;
      IF v_stock < v_item.quantity THEN
        RAISE EXCEPTION 'coral:insufficient_stock:%:%', v_stock, v_item.product_name;  -- name last: it may contain spaces or colons
      END IF;
      INSERT INTO inventory_movements (product_id, quantity_change, reason, note, created_by)
      VALUES (v_item.product_id, -v_item.quantity, 'sale', 'Order ' || v_order.reference, p_actor_id);
    END LOOP;
  ELSIF p_to = 'cancelled' AND v_order.status <> 'pending' THEN
    FOR v_item IN
      SELECT product_id, quantity FROM order_items
       WHERE order_id = p_order_id AND product_id IS NOT NULL ORDER BY product_id
    LOOP
      INSERT INTO inventory_movements (product_id, quantity_change, reason, note, created_by)
      VALUES (v_item.product_id, v_item.quantity, 'order_cancelled',
              'Order ' || v_order.reference || ' cancelled', p_actor_id);
    END LOOP;
  END IF;

  UPDATE orders
     SET status = p_to,
         confirmed_at = CASE WHEN p_to = 'confirmed' THEN now() ELSE confirmed_at END,
         completed_at = CASE WHEN p_to = 'completed' THEN now() ELSE completed_at END,
         cancelled_at = CASE WHEN p_to = 'cancelled' THEN now() ELSE cancelled_at END,
         updated_at = now()
   WHERE id = p_order_id;

  INSERT INTO order_events (order_id, kind, from_value, to_value, note, actor_id, actor_name)
  VALUES (p_order_id, 'status', v_order.status::text, p_to::text,
          nullif(trim(coalesce(p_note, '')), ''), p_actor_id, p_actor_name);

  RETURN p_to;
END;
$$;
--> statement-breakpoint

-- Record a payment received outside the website (cash, M-Pesa to the
-- shop's till, bank transfer). The order's payment status follows the total
-- of successful payments. The same M-Pesa code can't be recorded twice
-- (unique index payments_provider_reference_uq).
CREATE FUNCTION record_payment(
  p_order_id uuid,
  p_method payment_method,
  p_amount_kes integer,
  p_reference text,
  p_payer_phone text,
  p_actor_id text,
  p_actor_name text
)
RETURNS payment_status
LANGUAGE plpgsql
AS $$
DECLARE
  v_order orders%ROWTYPE;
  v_paid integer;
  v_status payment_status;
BEGIN
  SELECT * INTO v_order FROM orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'coral:order_not_found'; END IF;
  IF v_order.status = 'cancelled' THEN RAISE EXCEPTION 'coral:order_cancelled'; END IF;
  IF v_order.payment_status = 'refunded' THEN RAISE EXCEPTION 'coral:order_refunded'; END IF;
  IF p_amount_kes IS NULL OR p_amount_kes <= 0 OR p_amount_kes > 100000000 THEN
    RAISE EXCEPTION 'coral:invalid_amount';
  END IF;

  INSERT INTO payments (order_id, method, status, amount_kes, payer_phone, provider_reference, recorded_by)
  VALUES (p_order_id, p_method, 'succeeded', p_amount_kes, p_payer_phone,
          nullif(upper(trim(coalesce(p_reference, ''))), ''), p_actor_id);

  SELECT coalesce(sum(amount_kes), 0) INTO v_paid
    FROM payments WHERE order_id = p_order_id AND status = 'succeeded';
  v_status := CASE WHEN v_paid >= v_order.total_kes THEN 'paid' ELSE 'partially_paid' END;

  UPDATE orders SET payment_status = v_status, updated_at = now() WHERE id = p_order_id;

  INSERT INTO order_events (order_id, kind, from_value, to_value, note, actor_id, actor_name)
  VALUES (p_order_id, 'payment', v_order.payment_status::text, v_status::text,
          'KES ' || p_amount_kes || ' by ' || p_method::text
            || coalesce(' (' || nullif(upper(trim(coalesce(p_reference, ''))), '') || ')', ''),
          p_actor_id, p_actor_name);

  RETURN v_status;
END;
$$;
--> statement-breakpoint

-- Mark money returned to the customer. Recorded payments stay as history.
CREATE FUNCTION mark_order_refunded(
  p_order_id uuid,
  p_note text,
  p_actor_id text,
  p_actor_name text
)
RETURNS payment_status
LANGUAGE plpgsql
AS $$
DECLARE
  v_order orders%ROWTYPE;
BEGIN
  SELECT * INTO v_order FROM orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'coral:order_not_found'; END IF;
  IF v_order.payment_status NOT IN ('paid', 'partially_paid') THEN
    RAISE EXCEPTION 'coral:nothing_to_refund';
  END IF;

  UPDATE orders SET payment_status = 'refunded', updated_at = now() WHERE id = p_order_id;
  INSERT INTO order_events (order_id, kind, from_value, to_value, note, actor_id, actor_name)
  VALUES (p_order_id, 'payment', v_order.payment_status::text, 'refunded',
          nullif(trim(coalesce(p_note, '')), ''), p_actor_id, p_actor_name);
  RETURN 'refunded';
END;
$$;
