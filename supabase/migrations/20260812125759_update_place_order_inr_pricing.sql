-- ============================================================
-- 1. Update place_order() to compute grand total (subtotal + shipping + tax) server-side
-- ============================================================
CREATE OR REPLACE FUNCTION place_order(
  p_customer_name text,
  p_email text,
  p_phone text,
  p_address text,
  p_city text,
  p_state text,
  p_postal_code text,
  p_items jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order_id uuid;
  v_subtotal numeric(10,2) := 0;
  v_shipping numeric(10,2) := 0;
  v_tax numeric(10,2) := 0;
  v_grand_total numeric(10,2) := 0;
  v_item jsonb;
  v_product_id uuid;
  v_quantity int;
  v_price numeric(10,2);
  v_stock int;
  v_product_name text;
  v_free_shipping_threshold numeric := 500;
  v_shipping_flat numeric := 99;
  v_tax_rate numeric := 0.08;
BEGIN
  -- Basic validation
  IF p_customer_name IS NULL OR btrim(p_customer_name) = '' THEN
    RAISE EXCEPTION 'Full name is required';
  END IF;
  IF p_email IS NULL OR p_email !~ '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$' THEN
    RAISE EXCEPTION 'A valid email address is required';
  END IF;
  IF p_phone IS NULL OR p_phone !~ '^[0-9+\-\s()]{7,20}$' THEN
    RAISE EXCEPTION 'A valid phone number is required';
  END IF;
  IF p_address IS NULL OR btrim(p_address) = '' THEN
    RAISE EXCEPTION 'Street address is required';
  END IF;
  IF p_city IS NULL OR btrim(p_city) = '' THEN
    RAISE EXCEPTION 'City is required';
  END IF;
  IF p_state IS NULL OR btrim(p_state) = '' THEN
    RAISE EXCEPTION 'State is required';
  END IF;
  IF p_postal_code IS NULL OR btrim(p_postal_code) = '' THEN
    RAISE EXCEPTION 'Postal code is required';
  END IF;
  IF p_items IS NULL OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Cart is empty';
  END IF;

  -- Create the order header
  INSERT INTO orders (customer_name, email, phone, address, city, state, postal_code, total_amount, status)
  VALUES (p_customer_name, p_email, p_phone, p_address, p_city, p_state, p_postal_code, 0, 'confirmed')
  RETURNING id INTO v_order_id;

  -- Process each item: validate stock, get real price, decrement stock
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items) LOOP
    v_product_id := v_item->>'product_id';
    v_quantity := (v_item->>'quantity')::int;

    IF v_quantity IS NULL OR v_quantity <= 0 THEN
      RAISE EXCEPTION 'Invalid quantity for product %', v_product_id;
    END IF;

    SELECT price, stock, name INTO v_price, v_stock, v_product_name
    FROM products WHERE id = v_product_id;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Product % does not exist', v_product_id;
    END IF;

    IF v_stock < v_quantity THEN
      RAISE EXCEPTION 'Not enough stock for "%". Available: %, Requested: %',
        v_product_name, v_stock, v_quantity;
    END IF;

    -- Insert order item with the SERVER-SIDE price (never trust client)
    INSERT INTO order_items (order_id, product_id, quantity, price)
    VALUES (v_order_id, v_product_id, v_quantity, v_price);

    -- Decrement stock
    UPDATE products SET stock = stock - v_quantity WHERE id = v_product_id;

    v_subtotal := v_subtotal + (v_price * v_quantity);
  END LOOP;

  -- Server-side shipping + tax calculation (never trust client)
  IF v_subtotal >= v_free_shipping_threshold THEN
    v_shipping := 0;
  ELSE
    v_shipping := v_shipping_flat;
  END IF;
  v_tax := v_subtotal * v_tax_rate;
  v_grand_total := v_subtotal + v_shipping + v_tax;

  -- Update the order with the grand total (subtotal + shipping + tax)
  UPDATE orders SET total_amount = v_grand_total WHERE id = v_order_id;

  RETURN jsonb_build_object(
    'order_id', v_order_id,
    'total_amount', v_grand_total
  );
EXCEPTION
  WHEN OTHERS THEN
    RAISE;
END;
$$;

-- Re-grant execute (function signature unchanged but be safe)
REVOKE ALL ON FUNCTION place_order(text,text,text,text,text,text,text,jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION place_order(text,text,text,text,text,text,text,jsonb) TO anon, authenticated;

-- ============================================================
-- 2. Update all seed product prices to realistic INR values
-- ============================================================
UPDATE products SET price = 7999 WHERE name = 'Aurora Wireless Headphones';
UPDATE products SET price = 12499 WHERE name = 'Pulse Smart Watch';
UPDATE products SET price = 2499 WHERE name = 'SoundWave Bluetooth Speaker';

UPDATE products SET price = 1299 WHERE name = 'Nordic Non-Stick Fry Pan';
UPDATE products SET price = 2199 WHERE name = 'Morning Brew Coffee Maker';
UPDATE products SET price = 1799 WHERE name = 'Precision Chef Knife';

UPDATE products SET price = 2999 WHERE name = 'Milano Leather Handbag';
UPDATE products SET price = 1499 WHERE name = 'Aviator Polarized Sunglasses';
UPDATE products SET price = 2499 WHERE name = 'Stride Running Sneakers';

UPDATE products SET price = 799 WHERE name = 'Glow Hydrating Skincare Serum';
UPDATE products SET price = 599 WHERE name = 'Velvet Matte Lipstick Set';
UPDATE products SET price = 1499 WHERE name = 'Lumiere Eau de Parfum';

UPDATE products SET price = 499 WHERE name = 'Artisan Notebook Set';
UPDATE products SET price = 899 WHERE name = 'Heritage Fountain Pen';
UPDATE products SET price = 749 WHERE name = 'Journal Collection Bundle';

UPDATE products SET price = 1299 WHERE name = 'Genuine Leather Wallet';
UPDATE products SET price = 2299 WHERE name = 'Trailblazer Backpack';
UPDATE products SET price = 3499 WHERE name = 'Classic Analog Wristwatch';
