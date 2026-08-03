-- ============================================================
--  NOMADE FOOD TRUCKS - Script de base de datos (MySQL / WampServer)
--  Compatible con phpMyAdmin. Ejecutar completo para crear
--  la base de datos, tablas y datos de prueba.
-- ============================================================

DROP DATABASE IF EXISTS nomade;
CREATE DATABASE nomade CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE nomade;

-- ------------------------------------------------------------
--  Tabla: categories (categorias de comida)
-- ------------------------------------------------------------
CREATE TABLE categories (
  id       INT AUTO_INCREMENT PRIMARY KEY,
  name     VARCHAR(60)  NOT NULL,
  icon     VARCHAR(60)  NOT NULL DEFAULT 'fa-utensils'
);

-- ------------------------------------------------------------
--  Tabla: users (vendedores / admin)
--  role: 'seller' | 'admin'
-- ------------------------------------------------------------
CREATE TABLE users (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(120) NOT NULL,
  email         VARCHAR(160) NOT NULL UNIQUE,
  password      VARCHAR(255) NOT NULL,
  role          ENUM('seller','admin') NOT NULL DEFAULT 'seller',
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ------------------------------------------------------------
--  Tabla: trucks (food trucks)
--  status: 'pending' | 'approved' | 'rejected'  (validacion admin)
--  subscription: 'active' | 'inactive' | 'pending'
--  is_open: ubicacion encendida/apagada en tiempo real
-- ------------------------------------------------------------
CREATE TABLE trucks (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  user_id       INT NOT NULL,
  name          VARCHAR(140) NOT NULL,
  category_id   INT,
  description   TEXT,
  image         VARCHAR(255) DEFAULT '/assets/logo.png',
  lat           DECIMAL(10,7) NOT NULL DEFAULT -33.4489000,
  lng           DECIMAL(10,7) NOT NULL DEFAULT -70.6693000,
  address       VARCHAR(200),
  is_open       TINYINT(1) NOT NULL DEFAULT 0,
  status        ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  subscription  ENUM('active','inactive','pending') NOT NULL DEFAULT 'pending',
  rating        DECIMAL(2,1) DEFAULT 4.5,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id)     REFERENCES users(id)      ON DELETE CASCADE,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
);

-- ------------------------------------------------------------
--  Tabla: dishes (platillos del menu)
--  tags: palabras clave para el buscador de antojos
--        (ej. "picante,sin gluten,economico")
-- ------------------------------------------------------------
CREATE TABLE dishes (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  truck_id      INT NOT NULL,
  name          VARCHAR(140) NOT NULL,
  description   TEXT,
  price         DECIMAL(10,0) NOT NULL DEFAULT 0,
  image         VARCHAR(255) DEFAULT '/assets/logo.png',
  category_id   INT,
  tags          VARCHAR(255) DEFAULT '',
  popular       TINYINT(1) NOT NULL DEFAULT 0,
  FOREIGN KEY (truck_id)    REFERENCES trucks(id)     ON DELETE CASCADE,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
);

-- ------------------------------------------------------------
--  Tabla: location_history (historial de ubicaciones del truck)
-- ------------------------------------------------------------
CREATE TABLE location_history (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  truck_id   INT NOT NULL,
  address    VARCHAR(200),
  lat        DECIMAL(10,7),
  lng        DECIMAL(10,7),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (truck_id) REFERENCES trucks(id) ON DELETE CASCADE
);

-- ------------------------------------------------------------
--  Tabla: orders (pedidos take away)
--  status: 'preliminar' | 'confirmado' | 'retirado'
-- ------------------------------------------------------------
CREATE TABLE orders (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  truck_id      INT NOT NULL,
  customer_name VARCHAR(140) NOT NULL DEFAULT 'Cliente',
  pickup_time   VARCHAR(20),
  total         DECIMAL(10,0) NOT NULL DEFAULT 0,
  status        ENUM('preliminar','confirmado','retirado') NOT NULL DEFAULT 'preliminar',
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (truck_id) REFERENCES trucks(id) ON DELETE CASCADE
);

-- ------------------------------------------------------------
--  Tabla: order_items (items de cada pedido)
-- ------------------------------------------------------------
CREATE TABLE order_items (
  id        INT AUTO_INCREMENT PRIMARY KEY,
  order_id  INT NOT NULL,
  dish_id   INT,
  dish_name VARCHAR(140),
  qty       INT NOT NULL DEFAULT 1,
  price     DECIMAL(10,0) NOT NULL DEFAULT 0,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
);

-- ------------------------------------------------------------
--  Tabla: reports (contenido reportado para moderacion admin)
-- ------------------------------------------------------------
CREATE TABLE reports (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  truck_id   INT NOT NULL,
  reason     VARCHAR(255),
  resolved   TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (truck_id) REFERENCES trucks(id) ON DELETE CASCADE
);

-- ============================================================
--  DATOS DE PRUEBA
-- ============================================================

INSERT INTO categories (id, name, icon) VALUES
  (1, 'Postres',      'fa-ice-cream'),
  (2, 'Arabe',        'fa-drumstick-bite'),
  (3, 'Pizza',        'fa-pizza-slice'),
  (4, 'Hamburguesas', 'fa-burger'),
  (5, 'Mexicano',     'fa-pepper-hot'),
  (6, 'Cafe',         'fa-mug-hot'),
  (7, 'Vegano',       'fa-leaf');

-- Password de todos los usuarios de prueba: "123456"
-- Hash bcrypt de "123456"
INSERT INTO users (id, name, email, password, role) VALUES
  (1, 'Admin Nomade', 'admin@nomade.cl', '$2a$10$p71T96rMA137a7Zdek/7aOxq0g9v3VE/O1FfSkbkrDRF6KM1LCGTq', 'admin'),
  (2, 'Carlos Perez', 'carlos@truck.cl', '$2a$10$p71T96rMA137a7Zdek/7aOxq0g9v3VE/O1FfSkbkrDRF6KM1LCGTq', 'seller'),
  (3, 'Fatima Haddad','fatima@truck.cl', '$2a$10$p71T96rMA137a7Zdek/7aOxq0g9v3VE/O1FfSkbkrDRF6KM1LCGTq', 'seller'),
  (4, 'Luigi Rossi',  'luigi@truck.cl',  '$2a$10$p71T96rMA137a7Zdek/7aOxq0g9v3VE/O1FfSkbkrDRF6KM1LCGTq', 'seller'),
  (5, 'Ana Torres',   'ana@truck.cl',    '$2a$10$p71T96rMA137a7Zdek/7aOxq0g9v3VE/O1FfSkbkrDRF6KM1LCGTq', 'seller');

INSERT INTO trucks (id, user_id, name, category_id, description, image, lat, lng, address, is_open, status, subscription, rating) VALUES
  (1, 2, 'El Dulce Nomade',   1, 'Postres artesanales y helados de autor.',        '/assets/dulce-nomade.png', -29.4131000, -66.8558000, 'Plaza 25 de Mayo, La Rioja',        1, 'approved', 'active',   4.8),
  (2, 3, 'Sabor de Arabia',   2, 'Shawarma, falafel y kebabs autenticos.',         '/assets/sabor-arabia.png', -29.4105000, -66.8570000, 'Av. San Nicolas de Bari, La Rioja', 1, 'approved', 'active',   4.6),
  (3, 4, 'Pizza Sobre Ruedas',3, 'Pizzas napolitanas a la lena, masa madre.',      '/assets/pizza-sobre-ruedas.png', -29.4238000, -66.8490000, 'Parque Yacampis, La Rioja',         0, 'approved', 'active',   4.7),
  (4, 5, 'Green Wheels',      7, 'Comida vegana fresca y bowls saludables.',       '/assets/green-wheels.png', -29.3980000, -66.8450000, 'Parque de la Ciudad, La Rioja',     1, 'pending',  'pending',  4.5);

INSERT INTO dishes (truck_id, name, description, price, image, category_id, tags, popular) VALUES
  (1, 'Helado de Pistacho',   'Cremoso helado artesanal de pistacho siciliano.',       3500, '/assets/helado-pistacho.png', 1, 'dulce,frio,sin gluten',        1),
  (1, 'Brownie con Nutella',  'Brownie tibio de chocolate con salsa de avellanas.',    4200, '/assets/brownie-nutella.png', 1, 'dulce,caliente',               1),
  (1, 'Cheesecake Frutilla',  'Cheesecake horneado con coulis de frutillas.',          4000, '/assets/cheesecake-frutilla.jpg', 1, 'dulce,sin gluten',             0),
  (2, 'Shawarma de Pollo',    'Pollo marinado, salsa de ajo y vegetales frescos.',     5500, '/assets/shawarma-pollo.jpg', 2, 'picante,economico',            1),
  (2, 'Falafel Bowl',         'Bolitas de garbanzo, hummus y tabule.',                 5000, '/assets/falafel-bowl.jpg', 2, 'vegano,sin gluten,economico', 1),
  (2, 'Kebab Mixto',          'Cordero y pollo con especias arabes.',                  6500, '/assets/kebab-mixto.jpg', 2, 'picante',                      0),
  (3, 'Pizza Margarita',      'Tomate San Marzano, mozzarella y albahaca.',            7900, '/assets/pizza-margarita.jpg', 3, 'clasica',                      1),
  (3, 'Pizza Pepperoni',      'Doble pepperoni y queso fundido.',                      8900, '/assets/pizza-pepperoni.jpg', 3, 'picante',                      1),
  (3, 'Pizza Vegetariana',    'Pimenton, champinon, cebolla y aceitunas.',             8500, '/assets/pizza-vegetariana.jpg', 3, 'vegetariano',                  0),
  (4, 'Buddha Bowl',          'Quinoa, palta, garbanzos y vegetales asados.',          6900, '/assets/buddha-bowl.jpg', 7, 'vegano,sin gluten,saludable',  1),
  (4, 'Burger Vegana',        'Hamburguesa de lentejas con mayo vegana.',              6500, '/assets/burger-vegana.jpg', 7, 'vegano,economico',             0);

INSERT INTO location_history (truck_id, address, lat, lng) VALUES
  (1, 'Barrio Vargas, La Rioja',     -29.4180000, -66.8620000),
  (1, 'Plaza San Martin, La Rioja',  -29.4160000, -66.8600000),
  (2, 'Av. Rivadavia, La Rioja',     -29.4090000, -66.8535000);

INSERT INTO orders (id, truck_id, customer_name, pickup_time, total, status) VALUES
  (1, 1, 'Maria Gonzalez', '18:30', 7700, 'confirmado'),
  (2, 2, 'Pedro Soto',     '13:15', 10500, 'retirado');

INSERT INTO order_items (order_id, dish_id, dish_name, qty, price) VALUES
  (1, 1, 'Helado de Pistacho', 1, 3500),
  (1, 2, 'Brownie con Nutella', 1, 4200),
  (2, 4, 'Shawarma de Pollo', 1, 5500),
  (2, 5, 'Falafel Bowl', 1, 5000);

INSERT INTO reports (truck_id, reason, resolved) VALUES
  (3, 'Nombre reportado por posible contenido enganoso.', 0);
