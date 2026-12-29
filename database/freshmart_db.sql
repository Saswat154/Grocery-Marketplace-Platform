-- ============================================================================
-- FRESHMART - Complete Multi-Store Grocery Marketplace & Delivery Platform
-- MySQL Database Schema (InnoDB, utf8mb4)
-- ============================================================================

CREATE DATABASE IF NOT EXISTS freshmart_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE freshmart_db;

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS notifications;
DROP TABLE IF EXISTS reviews;
DROP TABLE IF EXISTS delivery_locations;
DROP TABLE IF EXISTS delivery_assignments;
DROP TABLE IF EXISTS payments;
DROP TABLE IF EXISTS order_items;
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS coupons;
DROP TABLE IF EXISTS cart_items;
DROP TABLE IF EXISTS carts;
DROP TABLE IF EXISTS store_products;
DROP TABLE IF EXISTS products;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS addresses;
DROP TABLE IF EXISTS delivery_partners;
DROP TABLE IF EXISTS store_managers;
DROP TABLE IF EXISTS grocery_stores;
DROP TABLE IF EXISTS admins;
DROP TABLE IF EXISTS customers;
DROP TABLE IF EXISTS users;

SET FOREIGN_KEY_CHECKS = 1;

-- 1. users
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  phone VARCHAR(20) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('customer', 'admin', 'store_manager', 'delivery_partner') NOT NULL DEFAULT 'customer',
  avatar_url VARCHAR(500) DEFAULT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_users_role (role),
  INDEX idx_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. customers
CREATE TABLE customers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL UNIQUE,
  loyalty_points INT NOT NULL DEFAULT 0,
  preferred_store_id INT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_customers_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. admins
CREATE TABLE admins (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL UNIQUE,
  department VARCHAR(100) DEFAULT 'Operations',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_admins_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. grocery_stores
CREATE TABLE grocery_stores (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  slug VARCHAR(170) NOT NULL UNIQUE,
  description TEXT,
  logo_url VARCHAR(500) DEFAULT NULL,
  banner_url VARCHAR(500) DEFAULT NULL,
  address VARCHAR(255) NOT NULL,
  city VARCHAR(100) NOT NULL,
  state VARCHAR(100) NOT NULL,
  pincode VARCHAR(20) NOT NULL,
  latitude DECIMAL(10, 7) NOT NULL,
  longitude DECIMAL(10, 7) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  email VARCHAR(160) NOT NULL,
  is_open TINYINT(1) NOT NULL DEFAULT 1,
  approval_status ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
  rating DECIMAL(3, 2) NOT NULL DEFAULT 4.50,
  total_reviews INT NOT NULL DEFAULT 0,
  delivery_time_mins INT NOT NULL DEFAULT 25,
  min_order_amount DECIMAL(10, 2) NOT NULL DEFAULT 99.00,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_stores_status (approval_status, is_open),
  INDEX idx_stores_city (city)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. store_managers
CREATE TABLE store_managers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL UNIQUE,
  store_id INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_sm_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_sm_store FOREIGN KEY (store_id) REFERENCES grocery_stores(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. delivery_partners
CREATE TABLE delivery_partners (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL UNIQUE,
  vehicle_type ENUM('bicycle', 'scooter', 'motorcycle', 'van') NOT NULL DEFAULT 'motorcycle',
  vehicle_number VARCHAR(40) NOT NULL,
  license_number VARCHAR(60) NOT NULL,
  approval_status ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
  is_online TINYINT(1) NOT NULL DEFAULT 0,
  current_latitude DECIMAL(10, 7) DEFAULT NULL,
  current_longitude DECIMAL(10, 7) DEFAULT NULL,
  rating DECIMAL(3, 2) NOT NULL DEFAULT 4.80,
  total_deliveries INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_dp_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_dp_status (approval_status, is_online)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. addresses
CREATE TABLE addresses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  label VARCHAR(50) NOT NULL DEFAULT 'Home',
  full_name VARCHAR(120) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  address_line1 VARCHAR(255) NOT NULL,
  address_line2 VARCHAR(255) DEFAULT NULL,
  city VARCHAR(100) NOT NULL,
  state VARCHAR(100) NOT NULL,
  pincode VARCHAR(20) NOT NULL,
  latitude DECIMAL(10, 7) DEFAULT NULL,
  longitude DECIMAL(10, 7) DEFAULT NULL,
  is_default TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_addr_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_addr_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. categories
CREATE TABLE categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  slug VARCHAR(120) NOT NULL UNIQUE,
  description VARCHAR(255) DEFAULT NULL,
  image_url VARCHAR(500) DEFAULT NULL,
  display_order INT NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. products
CREATE TABLE products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  category_id INT NOT NULL,
  name VARCHAR(160) NOT NULL,
  slug VARCHAR(180) NOT NULL UNIQUE,
  description TEXT,
  unit VARCHAR(40) NOT NULL DEFAULT '1 kg',
  image_url VARCHAR(500) DEFAULT NULL,
  gallery_urls JSON DEFAULT NULL,
  is_featured TINYINT(1) NOT NULL DEFAULT 0,
  is_trending TINYINT(1) NOT NULL DEFAULT 0,
  rating DECIMAL(3, 2) NOT NULL DEFAULT 4.50,
  total_reviews INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_prod_category FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT,
  INDEX idx_prod_category (category_id),
  INDEX idx_prod_featured (is_featured, is_trending)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. store_products
CREATE TABLE store_products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  store_id INT NOT NULL,
  product_id INT NOT NULL,
  price DECIMAL(10, 2) NOT NULL,
  discount_price DECIMAL(10, 2) DEFAULT NULL,
  stock_quantity INT NOT NULL DEFAULT 0,
  low_stock_threshold INT NOT NULL DEFAULT 10,
  is_available TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_store_product (store_id, product_id),
  CONSTRAINT fk_sp_store FOREIGN KEY (store_id) REFERENCES grocery_stores(id) ON DELETE CASCADE,
  CONSTRAINT fk_sp_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  INDEX idx_sp_store (store_id, is_available),
  INDEX idx_sp_stock (stock_quantity)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. carts
CREATE TABLE carts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL UNIQUE,
  store_id INT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_cart_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_cart_store FOREIGN KEY (store_id) REFERENCES grocery_stores(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12. cart_items
CREATE TABLE cart_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  cart_id INT NOT NULL,
  store_product_id INT NOT NULL,
  quantity INT NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_cart_item (cart_id, store_product_id),
  CONSTRAINT fk_ci_cart FOREIGN KEY (cart_id) REFERENCES carts(id) ON DELETE CASCADE,
  CONSTRAINT fk_ci_sp FOREIGN KEY (store_product_id) REFERENCES store_products(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 13. coupons
CREATE TABLE coupons (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(40) NOT NULL UNIQUE,
  description VARCHAR(255) DEFAULT NULL,
  discount_type ENUM('percentage', 'flat') NOT NULL DEFAULT 'percentage',
  discount_value DECIMAL(10, 2) NOT NULL,
  min_order_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  max_discount_amount DECIMAL(10, 2) DEFAULT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  expires_at DATETIME DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 14. orders
CREATE TABLE orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_number VARCHAR(40) NOT NULL UNIQUE,
  customer_id INT NOT NULL,
  store_id INT NOT NULL,
  address_id INT NOT NULL,
  coupon_id INT DEFAULT NULL,
  subtotal DECIMAL(10, 2) NOT NULL,
  discount_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  delivery_fee DECIMAL(10, 2) NOT NULL DEFAULT 25.00,
  total_amount DECIMAL(10, 2) NOT NULL,
  payment_method ENUM('cod', 'demo_upi') NOT NULL DEFAULT 'cod',
  payment_status ENUM('pending', 'paid', 'failed', 'refunded') NOT NULL DEFAULT 'pending',
  order_status ENUM(
    'Order Placed',
    'Order Confirmed',
    'Preparing',
    'Ready for Pickup',
    'Delivery Partner Assigned',
    'Out for Delivery',
    'Delivered',
    'Cancelled'
  ) NOT NULL DEFAULT 'Order Placed',
  delivery_notes VARCHAR(255) DEFAULT NULL,
  cancellation_reason VARCHAR(255) DEFAULT NULL,
  estimated_delivery_mins INT DEFAULT 30,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_ord_customer FOREIGN KEY (customer_id) REFERENCES users(id) ON DELETE RESTRICT,
  CONSTRAINT fk_ord_store FOREIGN KEY (store_id) REFERENCES grocery_stores(id) ON DELETE RESTRICT,
  CONSTRAINT fk_ord_address FOREIGN KEY (address_id) REFERENCES addresses(id) ON DELETE RESTRICT,
  CONSTRAINT fk_ord_coupon FOREIGN KEY (coupon_id) REFERENCES coupons(id) ON DELETE SET NULL,
  INDEX idx_ord_customer (customer_id),
  INDEX idx_ord_store (store_id, order_status),
  INDEX idx_ord_status (order_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 15. order_items
CREATE TABLE order_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  store_product_id INT NOT NULL,
  product_name VARCHAR(160) NOT NULL,
  unit_price DECIMAL(10, 2) NOT NULL,
  quantity INT NOT NULL,
  total_price DECIMAL(10, 2) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_oi_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  CONSTRAINT fk_oi_sp FOREIGN KEY (store_product_id) REFERENCES store_products(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 16. payments
CREATE TABLE payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  user_id INT NOT NULL,
  payment_method ENUM('cod', 'demo_upi') NOT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  status ENUM('pending', 'success', 'failed', 'collected') NOT NULL DEFAULT 'pending',
  transaction_ref VARCHAR(120) DEFAULT NULL,
  gateway_response JSON DEFAULT NULL,
  is_simulation TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_pay_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  CONSTRAINT fk_pay_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT,
  INDEX idx_pay_order (order_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 17. delivery_assignments
CREATE TABLE delivery_assignments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL UNIQUE,
  delivery_partner_id INT NOT NULL,
  status ENUM('assigned', 'accepted', 'rejected', 'picked_up', 'delivered') NOT NULL DEFAULT 'assigned',
  assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  accepted_at DATETIME DEFAULT NULL,
  picked_up_at DATETIME DEFAULT NULL,
  delivered_at DATETIME DEFAULT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_da_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  CONSTRAINT fk_da_partner FOREIGN KEY (delivery_partner_id) REFERENCES delivery_partners(id) ON DELETE RESTRICT,
  INDEX idx_da_partner (delivery_partner_id, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 18. delivery_locations
CREATE TABLE delivery_locations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  delivery_partner_id INT NOT NULL,
  latitude DECIMAL(10, 7) NOT NULL,
  longitude DECIMAL(10, 7) NOT NULL,
  speed_kmh DECIMAL(6, 2) DEFAULT NULL,
  recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_dl_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  CONSTRAINT fk_dl_partner FOREIGN KEY (delivery_partner_id) REFERENCES delivery_partners(id) ON DELETE CASCADE,
  INDEX idx_dl_order_time (order_id, recorded_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 19. reviews
CREATE TABLE reviews (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  product_id INT DEFAULT NULL,
  store_id INT DEFAULT NULL,
  order_id INT DEFAULT NULL,
  rating TINYINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_rev_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_rev_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  CONSTRAINT fk_rev_store FOREIGN KEY (store_id) REFERENCES grocery_stores(id) ON DELETE CASCADE,
  CONSTRAINT fk_rev_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 20. notifications
CREATE TABLE notifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  order_id INT DEFAULT NULL,
  title VARCHAR(160) NOT NULL,
  message TEXT NOT NULL,
  type VARCHAR(50) NOT NULL DEFAULT 'order_update',
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_notif_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_notif_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE SET NULL,
  INDEX idx_notif_user (user_id, is_read)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- SEED DATA (Development accounts: password is "Password@123" for all)
-- bcrypt hash for "Password@123" ($2a$10$...)
-- ============================================================================

INSERT INTO users (id, name, email, phone, password_hash, role, is_active) VALUES
(1, 'FreshMart Super Admin', 'admin@freshmart.com', '9876543210', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'admin', 1),
(2, 'Aarav Sharma', 'customer@freshmart.com', '9876543211', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'customer', 1),
(3, 'Priya Nair', 'manager1@freshmart.com', '9876543212', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'store_manager', 1),
(4, 'Rohan Verma', 'manager2@freshmart.com', '9876543213', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'store_manager', 1),
(5, 'Vikram Singh', 'driver1@freshmart.com', '9876543214', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'delivery_partner', 1),
(6, 'Karan Patel', 'driver2@freshmart.com', '9876543215', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'delivery_partner', 1);

INSERT INTO admins (user_id, department) VALUES (1, 'Platform Operations');
INSERT INTO customers (user_id, loyalty_points) VALUES (2, 120);

INSERT INTO grocery_stores (id, name, slug, description, address, city, state, pincode, latitude, longitude, phone, email, is_open, approval_status, rating, total_reviews, delivery_time_mins, min_order_amount) VALUES
(1, 'FreshMart Express - Indiranagar', 'freshmart-indiranagar', 'Farm-fresh fruits, organic vegetables, dairy, and daily essentials delivered in 20 minutes.', '100 Feet Road, Indiranagar', 'Bengaluru', 'Karnataka', '560038', 12.9783692, 77.6408356, '08041234567', 'indiranagar@freshmart.com', 1, 'approved', 4.80, 340, 20, 99.00),
(2, 'GreenBasket Superstore - Koramangala', 'greenbasket-koramangala', 'Your neighborhood supermarket for fresh produce, bakery, grains, and household needs.', '80 Feet Road, Koramangala 4th Block', 'Bengaluru', 'Karnataka', '560034', 12.9351929, 77.6244807, '08041234568', 'koramangala@freshmart.com', 1, 'approved', 4.65, 215, 25, 149.00);

INSERT INTO store_managers (user_id, store_id) VALUES
(3, 1),
(4, 2);

INSERT INTO delivery_partners (user_id, vehicle_type, vehicle_number, license_number, approval_status, is_online, current_latitude, current_longitude, rating, total_deliveries) VALUES
(5, 'motorcycle', 'KA-01-FM-1024', 'KA0120220012345', 'approved', 1, 12.9750000, 77.6380000, 4.90, 148),
(6, 'scooter', 'KA-05-FM-2048', 'KA0520230054321', 'approved', 1, 12.9380000, 77.6260000, 4.75, 92);

INSERT INTO addresses (user_id, label, full_name, phone, address_line1, address_line2, city, state, pincode, latitude, longitude, is_default) VALUES
(2, 'Home', 'Aarav Sharma', '9876543211', '42, 12th Main Road, HAL 2nd Stage', 'Near Metro Station', 'Bengaluru', 'Karnataka', '560008', 12.9716000, 77.6412000, 1),
(2, 'Office', 'Aarav Sharma', '9876543211', 'Embassy Golf Links, Domlur', 'Tower B, 4th Floor', 'Bengaluru', 'Karnataka', '560071', 12.9569000, 77.6435000, 0);

-- 10 Required Categories
INSERT INTO categories (id, name, slug, description, image_url, display_order) VALUES
(1, 'Fruits', 'fruits', 'Fresh seasonal & exotic fruits', 'https://images.unsplash.com/photo-1619566636858-adf3ef46400b?w=400&q=80', 1),
(2, 'Vegetables', 'vegetables', 'Farm-fresh daily vegetables', 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=400&q=80', 2),
(3, 'Dairy Products', 'dairy-products', 'Milk, curd, paneer, butter & cheese', 'https://images.unsplash.com/photo-1628088062854-d1870b4553da?w=400&q=80', 3),
(4, 'Bakery', 'bakery', 'Freshly baked breads, buns & cakes', 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400&q=80', 4),
(5, 'Rice and Grains', 'rice-and-grains', 'Basmati rice, atta, dals & millets', 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400&q=80', 5),
(6, 'Snacks', 'snacks', 'Chips, biscuits, namkeen & dry fruits', 'https://images.unsplash.com/photo-1599490659213-e2b9527bd087?w=400&q=80', 6),
(7, 'Beverages', 'beverages', 'Juices, tea, coffee & soft drinks', 'https://images.unsplash.com/photo-1544145945-f90425340c7e?w=400&q=80', 7),
(8, 'Personal Care', 'personal-care', 'Soaps, shampoos, skincare & hygiene', 'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=400&q=80', 8),
(9, 'Household Essentials', 'household-essentials', 'Detergents, cleaners & home care', 'https://images.unsplash.com/photo-1585421514738-01798e348b17?w=400&q=80', 9),
(10, 'Meat and Eggs', 'meat-and-eggs', 'Fresh farm eggs, chicken & seafood', 'https://images.unsplash.com/photo-1587486913049-53fc88980cfc?w=400&q=80', 10);

-- Sample Products across all 10 categories
INSERT INTO products (id, category_id, name, slug, description, unit, image_url, is_featured, is_trending, rating, total_reviews) VALUES
(1, 1, 'Fresh Alphonso Mangoes', 'fresh-alphonso-mangoes', 'Sweet, juicy, naturally ripened Ratnagiri Alphonso mangoes.', '1 kg', 'https://images.unsplash.com/photo-1553279768-865429fa0078?w=500&q=80', 1, 1, 4.90, 84),
(2, 1, 'Organic Robusta Bananas', 'organic-robusta-bananas', 'Naturally grown energy-rich yellow bananas.', '6 pcs', 'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=500&q=80', 1, 0, 4.60, 42),
(3, 2, 'Farm Fresh Tomatoes', 'farm-fresh-tomatoes', 'Crisp red hybrid tomatoes sourced directly from local farms.', '1 kg', 'https://images.unsplash.com/photo-1546094096-0df4bcaaa337?w=500&q=80', 1, 1, 4.50, 65),
(4, 2, 'Baby Spinach (Palak)', 'baby-spinach-palak', 'Cleaned, tender green spinach leaves rich in iron.', '250 g', 'https://images.unsplash.com/photo-1576045057995-568f588f82fb?w=500&q=80', 0, 1, 4.70, 31),
(5, 3, 'A2 Gir Cow Fresh Milk', 'a2-gir-cow-fresh-milk', 'Pure, unhomogenized A2 cow milk delivered chilled.', '1 L', 'https://images.unsplash.com/photo-1563636619-e9143da7973b?w=500&q=80', 1, 1, 4.85, 110),
(6, 3, 'Artisanal Malai Paneer', 'artisanal-malai-paneer', 'Soft, creamy cottage cheese made from fresh whole milk.', '200 g', 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=500&q=80', 1, 0, 4.75, 58),
(7, 4, 'Whole Wheat Sourdough Bread', 'whole-wheat-sourdough-bread', 'Slow-fermented crusty sourdough loaf baked fresh every morning.', '400 g', 'https://images.unsplash.com/photo-1586444248902-2f64eddc13df?w=500&q=80', 1, 1, 4.80, 47),
(8, 5, 'Royal Aged Basmati Rice', 'royal-aged-basmati-rice', 'Extra-long grain aromatic basmati rice aged for 24 months.', '5 kg', 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=500&q=80', 1, 0, 4.70, 92),
(9, 6, 'Roasted Salted Almonds', 'roasted-salted-almonds', 'Crunchy California almonds lightly roasted with sea salt.', '200 g', 'https://images.unsplash.com/photo-1508061253366-f7da158b6d46?w=500&q=80', 0, 1, 4.65, 39),
(10, 7, 'Cold-Pressed Valencia Orange Juice', 'cold-pressed-orange-juice', '100% pure cold-pressed orange juice with zero added sugar.', '500 ml', 'https://images.unsplash.com/photo-1613478223719-2ab802602423?w=500&q=80', 1, 1, 4.75, 54),
(11, 8, 'Aloe Vera & Tea Tree Face Wash', 'aloe-vera-face-wash', 'Gentle daily cleanser for refreshed, hydrated skin.', '150 ml', 'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=500&q=80', 0, 0, 4.55, 28),
(12, 9, 'Plant-Based Liquid Detergent', 'plant-based-liquid-detergent', 'Eco-friendly laundry detergent tough on stains, gentle on fabrics.', '1 L', 'https://images.unsplash.com/photo-1585421514738-01798e348b17?w=500&q=80', 0, 0, 4.60, 33),
(13, 10, 'Free-Range Brown Eggs', 'free-range-brown-eggs', 'Protein-rich, antibiotic-free farm brown eggs.', '12 pcs', 'https://images.unsplash.com/photo-1582722872445-44dc5f7e3c8f?w=500&q=80', 1, 1, 4.85, 76);

-- Store-specific pricing and inventory
INSERT INTO store_products (store_id, product_id, price, discount_price, stock_quantity, low_stock_threshold, is_available) VALUES
(1, 1, 299.00, 249.00, 45, 10, 1),
(1, 2, 55.00, 45.00, 80, 15, 1),
(1, 3, 40.00, 32.00, 120, 20, 1),
(1, 4, 35.00, 28.00, 35, 10, 1),
(1, 5, 85.00, 79.00, 60, 12, 1),
(1, 6, 110.00, 95.00, 25, 8, 1),
(1, 7, 140.00, 120.00, 18, 5, 1),
(1, 8, 650.00, 549.00, 40, 10, 1),
(1, 9, 260.00, 219.00, 30, 8, 1),
(1, 10, 150.00, 129.00, 28, 8, 1),
(1, 11, 220.00, 189.00, 22, 6, 1),
(1, 12, 310.00, 269.00, 19, 6, 1),
(1, 13, 145.00, 129.00, 50, 10, 1),
(2, 1, 310.00, 259.00, 30, 10, 1),
(2, 3, 42.00, 35.00, 90, 15, 1),
(2, 5, 85.00, NULL, 40, 10, 1),
(2, 7, 145.00, 125.00, 14, 5, 1),
(2, 8, 640.00, 559.00, 25, 8, 1),
(2, 10, 155.00, 135.00, 20, 5, 1),
(2, 13, 150.00, 135.00, 35, 10, 1);

-- Coupons
INSERT INTO coupons (code, description, discount_type, discount_value, min_order_amount, max_discount_amount, is_active, expires_at) VALUES
('FRESH10', '10% off on orders above Rs. 199', 'percentage', 10.00, 199.00, 100.00, 1, '2027-12-31 23:59:59'),
('WELCOME50', 'Flat Rs. 50 off on your first order above Rs. 299', 'flat', 50.00, 299.00, 50.00, 1, '2027-12-31 23:59:59');
