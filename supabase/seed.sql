-- ============================================================================
-- WARUNG ULEG BU WATIK - DATA KATEGORI & MENU AWAL (IDEMPOTENT)
-- Jalankan file ini di Supabase SQL Editor SETELAH menjalankan supabase/schema.sql.
-- Aman dijalankan berulang kali: tidak akan membuat duplikasi kategori/menu.
-- ============================================================================

BEGIN;

-- 1. Kategori Menu
INSERT INTO public.categories (name, sort_order) VALUES
  ('PAKET 11K', 1),
  ('PAKET JUMBO', 2),
  ('MENU ULEGAN', 3),
  ('LAUK', 4),
  ('MINUMAN', 5)
ON CONFLICT (name) DO UPDATE
SET sort_order = EXCLUDED.sort_order;

-- 2. Menu Awal: PAKET 11K
INSERT INTO public.menus (category_id, name, price, is_available)
SELECT c.id, v.name, v.price, true
FROM public.categories c
JOIN (VALUES
  ('Nasi Soto + Gorengan 1 + Teh panas/es', 11000),
  ('Nasi Ayam Geprek Ori (goreng/bakar) + Teh panas/es', 11000)
) AS v(name, price) ON true
WHERE c.name = 'PAKET 11K'
ON CONFLICT ON CONSTRAINT menus_category_name_unique DO UPDATE
SET price = EXCLUDED.price;

-- 3. Menu Awal: PAKET JUMBO
INSERT INTO public.menus (category_id, name, price, is_available)
SELECT c.id, v.name, v.price, true
FROM public.categories c
JOIN (VALUES
  ('Nasi Ayam Geprek Black Paper + Teh panas/es', 17000),
  ('Ayam Geprek Jumbo Keju + Teh panas/es', 17000),
  ('Ayam Geprek Jumbo BBQ + Teh panas/es', 17000)
) AS v(name, price) ON true
WHERE c.name = 'PAKET JUMBO'
ON CONFLICT ON CONSTRAINT menus_category_name_unique DO UPDATE
SET price = EXCLUDED.price;

-- 4. Menu Awal: MENU ULEGAN
INSERT INTO public.menus (category_id, name, price, is_available)
SELECT c.id, v.name, v.price, true
FROM public.categories c
JOIN (VALUES
  ('Nasi Pecel', 8000),
  ('Gado-gado', 12000),
  ('Nasi/Lontong Tahu Campur', 8000)
) AS v(name, price) ON true
WHERE c.name = 'MENU ULEGAN'
ON CONFLICT ON CONSTRAINT menus_category_name_unique DO UPDATE
SET price = EXCLUDED.price;

-- 5. Menu Awal: LAUK
INSERT INTO public.menus (category_id, name, price, is_available)
SELECT c.id, v.name, v.price, true
FROM public.categories c
JOIN (VALUES
  ('Ayam Geprek Biasa/Bakar', 7000),
  ('Ayam Geprek Jumbo (Keju/Black Paper/BBQ)', 10000),
  ('Aneka Gorengan', 1000),
  ('Perkedel Kentang', 3000)
) AS v(name, price) ON true
WHERE c.name = 'LAUK'
ON CONFLICT ON CONSTRAINT menus_category_name_unique DO UPDATE
SET price = EXCLUDED.price;

-- 6. Menu Awal: MINUMAN
INSERT INTO public.menus (category_id, name, price, is_available)
SELECT c.id, v.name, v.price, true
FROM public.categories c
JOIN (VALUES
  ('Teh panas/es', 3000),
  ('Jeruk panas/es', 5000),
  ('Kopi panas/es', 4000),
  ('Kopi Hitam Kapal Api', 4000)
) AS v(name, price) ON true
WHERE c.name = 'MINUMAN'
ON CONFLICT ON CONSTRAINT menus_category_name_unique DO UPDATE
SET price = EXCLUDED.price;

COMMIT;

-- Verifikasi jumlah data (opsional untuk melihat hasil di SQL Editor):
-- SELECT c.name AS kategori, count(m.id) AS jumlah_menu
-- FROM public.categories c
-- LEFT JOIN public.menus m ON m.category_id = c.id
-- GROUP BY c.id, c.name, c.sort_order
-- ORDER BY c.sort_order;
