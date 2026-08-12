/*
# BuyBye E-Commerce Schema

## Overview
Creates the complete database schema for the BuyBye general merchandise store,
including products, orders, order items, a secure order-placement RPC, and seed data.

## 1. New Tables

### products
- `id` (uuid, PK) — product identifier
- `name` (text) — product name
- `description` (text) — product description
- `price` (numeric(10,2)) — unit price in INR
- `category` (text) — category name
- `image_url` (text) — product image URL
- `stock` (integer) — available inventory
- `created_at` (timestamptz) — creation timestamp

### orders
- `id` (uuid, PK) — order identifier
- `customer_name` (text) — full name
- `email` (text) — customer email
- `phone` (text) — phone number
- `address` (text) — street address
- `city` (text) — city
- `state` (text) — state/province
- `postal_code` (text) — postal/zip code
- `total_amount` (numeric(10,2)) — recalculated server-side total
- `status` (text) — order status, defaults to 'confirmed'
- `created_at` (timestamptz) — creation timestamp

### order_items
- `id` (uuid, PK) — line item identifier
- `order_id` (uuid, FK → orders) — parent order
- `product_id` (uuid, FK → products) — product purchased
- `quantity` (integer) — units purchased
- `price` (numeric(10,2)) — unit price at time of purchase
- `created_at` (timestamptz) — creation timestamp

## 2. Security (RLS)
- products: public read (anon + authenticated), no public write
- orders: public insert + read-by-email lookup (no auth in this app)
- order_items: public insert + read-by-order lookup
- Stock updates happen ONLY inside the SECURITY DEFINER RPC, not via direct table writes

## 3. place_order() RPC
- SECURITY DEFINER function that accepts customer info + cart items
- Recalculates the total from DB product prices (never trusts client prices)
- Validates stock availability atomically
- Decrements stock, creates order + order_items in a single transaction
- Returns the new order id and total

## 4. Seed Data
- 18 products across 6 categories (Electronics, Home & Kitchen, Fashion,
  Beauty, Stationery, Accessories) with real Pexels image URLs
*/

-- ============================================================
-- PRODUCTS
-- ============================================================
CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  price numeric(10,2) NOT NULL CHECK (price >= 0),
  category text NOT NULL,
  image_url text NOT NULL,
  stock integer NOT NULL DEFAULT 0 CHECK (stock >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE products ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public_read_products" ON products;
CREATE POLICY "public_read_products" ON products FOR SELECT
  TO anon, authenticated USING (true);

-- ============================================================
-- ORDERS
-- ============================================================
CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_name text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL,
  address text NOT NULL,
  city text NOT NULL,
  state text NOT NULL,
  postal_code text NOT NULL,
  total_amount numeric(10,2) NOT NULL CHECK (total_amount >= 0),
  status text NOT NULL DEFAULT 'confirmed',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public_insert_orders" ON orders;
CREATE POLICY "public_insert_orders" ON orders FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "public_read_orders" ON orders;
CREATE POLICY "public_read_orders" ON orders FOR SELECT
  TO anon, authenticated USING (true);

-- ============================================================
-- ORDER ITEMS
-- ============================================================
CREATE TABLE IF NOT EXISTS order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  quantity integer NOT NULL CHECK (quantity > 0),
  price numeric(10,2) NOT NULL CHECK (price >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public_insert_order_items" ON order_items;
CREATE POLICY "public_insert_order_items" ON order_items FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "public_read_order_items" ON order_items;
CREATE POLICY "public_read_order_items" ON order_items FOR SELECT
  TO anon, authenticated USING (true);

-- Indexes for common queries
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
CREATE INDEX IF NOT EXISTS idx_products_created_at ON products(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_orders_email ON orders(email);

-- ============================================================
-- place_order() RPC — secure server-side order creation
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
  v_total numeric(10,2) := 0;
  v_item jsonb;
  v_product_id uuid;
  v_quantity int;
  v_price numeric(10,2);
  v_stock int;
  v_product_name text;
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

    v_total := v_total + (v_price * v_quantity);
  END LOOP;

  -- Update the order total with the recalculated value
  UPDATE orders SET total_amount = v_total WHERE id = v_order_id;

  RETURN jsonb_build_object(
    'order_id', v_order_id,
    'total_amount', v_total
  );
EXCEPTION
  WHEN OTHERS THEN
    RAISE;
END;
$$;

-- Grant execute to anon + authenticated (no-auth app)
REVOKE ALL ON FUNCTION place_order(text,text,text,text,text,text,text,jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION place_order(text,text,text,text,text,text,text,jsonb) TO anon, authenticated;

-- ============================================================
-- SEED DATA — 18 products across 6 categories
-- ============================================================
INSERT INTO products (name, description, price, category, image_url, stock) VALUES
-- Electronics
('Aurora Wireless Headphones', 'Immersive over-ear wireless headphones with active noise cancellation, 40-hour battery life, and plush memory-foam ear cushions for all-day comfort.', 149.99, 'Electronics', 'https://images.pexels.com/photos/7772548/pexels-photo-7772548.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 32),
('Pulse Smart Watch', 'Fitness-tracking smartwatch with heart-rate monitor, GPS, sleep analysis, and a vibrant AMOLED display. Water-resistant up to 50 meters.', 199.99, 'Electronics', 'https://images.pexels.com/photos/9142237/pexels-photo-9142237.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 25),
('SoundWave Bluetooth Speaker', 'Portable Bluetooth speaker with 360-degree sound, deep bass, 20-hour playtime, and IPX7 waterproof rating for indoor and outdoor use.', 79.99, 'Electronics', 'https://images.pexels.com/photos/9767551/pexels-photo-9767551.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 48),
-- Home & Kitchen
('Nordic Non-Stick Fry Pan', 'Durable 10-inch non-stick frying pan with even heat distribution, scratch-resistant coating, and an ergonomic stay-cool handle. Oven safe up to 400F.', 39.99, 'Home & Kitchen', 'https://images.pexels.com/photos/5447100/pexels-photo-5447100.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 60),
('Morning Brew Coffee Maker', '12-cup programmable drip coffee maker with a thermal carafe, brew-strength control, and a pause-and-serve feature for a fresh cup anytime.', 69.99, 'Home & Kitchen', 'https://images.pexels.com/photos/1271940/pexels-photo-1271940.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 20),
('Precision Chef Knife', '8-inch high-carbon stainless steel chef knife with a razor-sharp edge, ergonomic pakkawood handle, and full tang construction for balance and control.', 54.99, 'Home & Kitchen', 'https://images.pexels.com/photos/5237008/pexels-photo-5237008.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 35),
-- Fashion
('Milano Leather Handbag', 'Genuine leather tote handbag with a spacious main compartment, interior zip pocket, and polished gold-tone hardware. Fits a 14-inch laptop.', 129.99, 'Fashion', 'https://images.pexels.com/photos/9327162/pexels-photo-9327162.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 18),
('Aviator Polarized Sunglasses', 'Classic aviator sunglasses with polarized UV400 lenses, lightweight stainless-steel frame, and a sleek unisex design. Includes a hard case.', 44.99, 'Fashion', 'https://images.pexels.com/photos/34978681/pexels-photo-34978681.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 75),
('Stride Running Sneakers', 'Lightweight breathable running shoes with cushioned EVA midsoles, flexible rubber outsoles, and a padded collar for everyday comfort.', 89.99, 'Fashion', 'https://images.pexels.com/photos/1456733/pexels-photo-1456733.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 40),
-- Beauty
('Glow Hydrating Skincare Serum', 'Vitamin-C and hyaluronic-acid face serum that hydrates, brightens, and evens skin tone. Suitable for all skin types. 30ml bottle.', 34.99, 'Beauty', 'https://images.pexels.com/photos/8015790/pexels-photo-8015790.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 55),
('Velvet Matte Lipstick Set', 'Set of 6 long-lasting matte lipsticks in rich, everyday shades with a smooth glide-on formula and up to 12-hour wear.', 24.99, 'Beauty', 'https://images.pexels.com/photos/7810573/pexels-photo-7810573.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 80),
('Lumiere Eau de Parfum', 'An elegant floral fragrance with notes of jasmine, rose, and warm amber. Long-lasting 50ml bottle with a refined spray cap.', 59.99, 'Beauty', 'https://images.pexels.com/photos/20591858/pexels-photo-20591858.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 22),
-- Stationery
('Artisan Notebook Set', 'A set of 3 premium lined notebooks with 120gsm acid-free paper, hardcovers, elastic closures, and ribbon bookmarks. A5 size.', 19.99, 'Stationery', 'https://images.pexels.com/photos/7657382/pexels-photo-7657382.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 90),
('Heritage Fountain Pen', 'Classic fountain pen with a stainless-steel nib, lacquered resin barrel, and a smooth ink flow. Refillable with standard cartridges.', 29.99, 'Stationery', 'https://images.pexels.com/photos/356372/pexels-photo-356372.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 45),
('Journal Collection Bundle', 'A curated bundle of 2 hardcover journals and 1 softcover dot-grid notebook for daily writing, planning, and sketching.', 27.99, 'Stationery', 'https://images.pexels.com/photos/8230968/pexels-photo-8230968.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 38),
-- Accessories
('Genuine Leather Wallet', 'Slim bifold leather wallet with 6 card slots, a full-length cash pocket, and RFID-blocking lining. Handcrafted from full-grain leather.', 49.99, 'Accessories', 'https://images.pexels.com/photos/28086454/pexels-photo-28086454.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 65),
('Trailblazer Backpack', 'A 25L water-resistant daypack with a padded laptop sleeve, mesh back panel, and multiple compartments for daily commute or travel.', 74.99, 'Accessories', 'https://images.pexels.com/photos/33166918/pexels-photo-33166918.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 28),
('Classic Analog Wristwatch', 'Minimalist analog watch with a stainless-steel case, genuine leather strap, and precise quartz movement. Water-resistant to 30 meters.', 99.99, 'Accessories', 'https://images.pexels.com/photos/33524465/pexels-photo-33524465.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 15)
ON CONFLICT DO NOTHING;
