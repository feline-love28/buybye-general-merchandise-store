-- Refine product prices to realistic Indian retail values
-- with a varied catalog spread (₹299 to ₹6,999)

-- Electronics (headphones ₹1,299–₹5,999, smartwatch ₹1,999–₹7,999, speaker ₹1,499–₹4,999)
UPDATE products SET price = 4999 WHERE name = 'Aurora Wireless Headphones';
UPDATE products SET price = 6999 WHERE name = 'Pulse Smart Watch';
UPDATE products SET price = 1999 WHERE name = 'SoundWave Bluetooth Speaker';

-- Home & Kitchen (₹1,299–₹2,499 cookware, ₹1,499–₹6,999 appliances)
UPDATE products SET price = 1299 WHERE name = 'Nordic Non-Stick Fry Pan';
UPDATE products SET price = 2199 WHERE name = 'Morning Brew Coffee Maker';
UPDATE products SET price = 1499 WHERE name = 'Precision Chef Knife';

-- Fashion (₹500–₹3,000)
UPDATE products SET price = 2999 WHERE name = 'Milano Leather Handbag';
UPDATE products SET price = 1499 WHERE name = 'Aviator Polarized Sunglasses';
UPDATE products SET price = 2499 WHERE name = 'Stride Running Sneakers';

-- Beauty (₹200–₹2,000)
UPDATE products SET price = 799  WHERE name = 'Glow Hydrating Skincare Serum';
UPDATE products SET price = 599  WHERE name = 'Velvet Matte Lipstick Set';
UPDATE products SET price = 1499 WHERE name = 'Lumiere Eau de Parfum';

-- Stationery (₹49–₹599)
UPDATE products SET price = 299 WHERE name = 'Artisan Notebook Set';
UPDATE products SET price = 599 WHERE name = 'Heritage Fountain Pen';
UPDATE products SET price = 499 WHERE name = 'Journal Collection Bundle';

-- Accessories (₹199–₹1,499)
UPDATE products SET price = 1299 WHERE name = 'Genuine Leather Wallet';
UPDATE products SET price = 2299 WHERE name = 'Trailblazer Backpack';
UPDATE products SET price = 1499 WHERE name = 'Classic Analog Wristwatch';
