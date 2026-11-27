-- ============================================================================
-- WARUNG ULEG BU WATIK - DATABASE SCHEMA, RPC, & RLS POLICIES
-- Jalankan file ini pada Supabase SQL Editor.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. TABEL PROFILES (Hanya 1 role: admin)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text UNIQUE,
  full_name text NOT NULL DEFAULT 'Bu Watik',
  role text NOT NULL DEFAULT 'admin' CHECK (role = 'admin'),
  warung_name text NOT NULL DEFAULT 'Warung Uleg Bu Watik',
  warung_address text NOT NULL DEFAULT 'Ngaliyan, Semarang',
  phone text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 2. TABEL CATEGORIES
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 3. TABEL MENUS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.menus (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  name text NOT NULL,
  price integer NOT NULL CHECK (price >= 0),
  is_available boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT menus_category_name_unique UNIQUE (category_id, name)
);

-- ----------------------------------------------------------------------------
-- 4. TABEL TRANSACTIONS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_code text NOT NULL UNIQUE,
  order_channel text NOT NULL CHECK (
    order_channel IN ('Datang langsung', 'WhatsApp', 'GrabFood', 'GoFood', 'ShopeeFood')
  ),
  payment_method text NOT NULL CHECK (payment_method IN ('Cash', 'QRIS')),
  total_amount integer NOT NULL CHECK (total_amount >= 0),
  notes text NOT NULL DEFAULT '',
  transaction_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 5. TABEL TRANSACTION_ITEMS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.transaction_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_id uuid NOT NULL REFERENCES public.transactions(id) ON DELETE CASCADE,
  menu_id uuid REFERENCES public.menus(id) ON DELETE SET NULL,
  menu_name_snapshot text NOT NULL,
  unit_price_snapshot integer NOT NULL CHECK (unit_price_snapshot >= 0),
  quantity integer NOT NULL CHECK (quantity > 0),
  subtotal integer NOT NULL CHECK (subtotal >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 6. INDEKS PERFORMA
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_menus_category_id ON public.menus(category_id);
CREATE INDEX IF NOT EXISTS idx_menus_is_available ON public.menus(is_available);
CREATE INDEX IF NOT EXISTS idx_transactions_transaction_at ON public.transactions(transaction_at DESC);
CREATE INDEX IF NOT EXISTS idx_transactions_order_channel ON public.transactions(order_channel);
CREATE INDEX IF NOT EXISTS idx_transactions_payment_method ON public.transactions(payment_method);
CREATE INDEX IF NOT EXISTS idx_transaction_items_transaction_id ON public.transaction_items(transaction_id);
CREATE INDEX IF NOT EXISTS idx_transaction_items_menu_id ON public.transaction_items(menu_id);

-- ----------------------------------------------------------------------------
-- 7. FUNGSI & TRIGGER TIMESTAMP
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS trg_categories_updated_at ON public.categories;
CREATE TRIGGER trg_categories_updated_at
  BEFORE UPDATE ON public.categories
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS trg_menus_updated_at ON public.menus;
CREATE TRIGGER trg_menus_updated_at
  BEFORE UPDATE ON public.menus
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS trg_transactions_updated_at ON public.transactions;
CREATE TRIGGER trg_transactions_updated_at
  BEFORE UPDATE ON public.transactions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ----------------------------------------------------------------------------
-- 8. SEQUENCE & GENERATOR KODE TRANSAKSI
-- ----------------------------------------------------------------------------
CREATE SEQUENCE IF NOT EXISTS public.transaction_code_seq START 1;

CREATE OR REPLACE FUNCTION public.generate_transaction_code(p_transaction_at timestamptz)
RETURNS text
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_date_part text;
  v_seq bigint;
BEGIN
  v_date_part := to_char(COALESCE(p_transaction_at, now()) AT TIME ZONE 'Asia/Jakarta', 'YYYYMMDD');
  v_seq := nextval('public.transaction_code_seq');
  RETURN 'TRX-' || v_date_part || '-' || lpad(v_seq::text, 4, '0');
END;
$$;

REVOKE ALL ON FUNCTION public.generate_transaction_code(timestamptz) FROM PUBLIC, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 9. OTORISASI ADMIN, HAK AKSES TABEL, & ROW LEVEL SECURITY (RLS)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE auth.uid() IS NOT NULL
      AND id = auth.uid()
      AND role = 'admin'
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

-- Hak akses schema & tabel untuk role authenticated (tetap dibatasi oleh RLS)
GRANT USAGE ON SCHEMA public TO authenticated;

REVOKE ALL ON TABLE
  public.profiles,
  public.categories,
  public.menus,
  public.transactions,
  public.transaction_items
FROM PUBLIC, anon;

GRANT SELECT, UPDATE ON TABLE public.profiles TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.categories,
  public.menus,
  public.transactions,
  public.transaction_items
TO authenticated;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menus ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transaction_items ENABLE ROW LEVEL SECURITY;

-- Profiles policies
DROP POLICY IF EXISTS "Admin can view own profile" ON public.profiles;
CREATE POLICY "Admin can view own profile"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (id = auth.uid() AND public.is_admin());

DROP POLICY IF EXISTS "Admin can update own profile" ON public.profiles;
CREATE POLICY "Admin can update own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (id = auth.uid() AND public.is_admin())
  WITH CHECK (id = auth.uid() AND role = 'admin');

-- Categories policies
DROP POLICY IF EXISTS "Admin full access categories" ON public.categories;
CREATE POLICY "Admin full access categories"
  ON public.categories FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Menus policies
DROP POLICY IF EXISTS "Admin full access menus" ON public.menus;
CREATE POLICY "Admin full access menus"
  ON public.menus FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Transactions policies
DROP POLICY IF EXISTS "Admin full access transactions" ON public.transactions;
CREATE POLICY "Admin full access transactions"
  ON public.transactions FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Transaction items policies
DROP POLICY IF EXISTS "Admin full access transaction_items" ON public.transaction_items;
CREATE POLICY "Admin full access transaction_items"
  ON public.transaction_items FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ----------------------------------------------------------------------------
-- 10. ATOMIC RPC UNTUK SIMPAN & EDIT TRANSAKSI
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.create_transaction_with_items(
  p_order_channel text,
  p_payment_method text,
  p_transaction_at timestamptz,
  p_notes text,
  p_items jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id uuid;
  v_tx_id uuid;
  v_tx_code text;
  v_total integer := 0;
  v_item jsonb;
  v_menu_id uuid;
  v_qty integer;
  v_menu_record record;
  v_subtotal integer;
BEGIN
  v_admin_id := auth.uid();
  IF v_admin_id IS NULL OR NOT public.is_admin() THEN
    RAISE EXCEPTION 'Akses ditolak: hanya admin yang dapat mencatat transaksi.';
  END IF;

  IF p_order_channel NOT IN ('Datang langsung', 'WhatsApp', 'GrabFood', 'GoFood', 'ShopeeFood') THEN
    RAISE EXCEPTION 'Kanal pesanan tidak valid.';
  END IF;

  IF p_payment_method NOT IN ('Cash', 'QRIS') THEN
    RAISE EXCEPTION 'Metode pembayaran tidak valid.';
  END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Transaksi harus memiliki minimal satu item pesanan.';
  END IF;

  v_tx_code := public.generate_transaction_code(p_transaction_at);

  INSERT INTO public.transactions (
    transaction_code,
    order_channel,
    payment_method,
    total_amount,
    notes,
    transaction_at,
    created_by
  ) VALUES (
    v_tx_code,
    p_order_channel,
    p_payment_method,
    0,
    COALESCE(trim(p_notes), ''),
    COALESCE(p_transaction_at, now()),
    v_admin_id
  )
  RETURNING id INTO v_tx_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_menu_id := (v_item->>'menu_id')::uuid;
    v_qty := (v_item->>'quantity')::integer;

    IF v_menu_id IS NULL OR v_qty IS NULL OR v_qty <= 0 THEN
      RAISE EXCEPTION 'Setiap item harus memiliki menu yang valid dan jumlah positif.';
    END IF;

    SELECT id, name, price, is_available
    INTO v_menu_record
    FROM public.menus
    WHERE id = v_menu_id;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Menu tidak ditemukan.';
    END IF;

    IF NOT v_menu_record.is_available THEN
      RAISE EXCEPTION 'Menu "%" sedang tidak tersedia.', v_menu_record.name;
    END IF;

    v_subtotal := v_menu_record.price * v_qty;
    v_total := v_total + v_subtotal;

    INSERT INTO public.transaction_items (
      transaction_id,
      menu_id,
      menu_name_snapshot,
      unit_price_snapshot,
      quantity,
      subtotal
    ) VALUES (
      v_tx_id,
      v_menu_record.id,
      v_menu_record.name,
      v_menu_record.price,
      v_qty,
      v_subtotal
    );
  END LOOP;

  UPDATE public.transactions
  SET total_amount = v_total
  WHERE id = v_tx_id;

  RETURN (
    SELECT jsonb_build_object(
      'id', t.id,
      'transaction_code', t.transaction_code,
      'order_channel', t.order_channel,
      'payment_method', t.payment_method,
      'total_amount', t.total_amount,
      'notes', t.notes,
      'transaction_at', t.transaction_at
    )
    FROM public.transactions t
    WHERE t.id = v_tx_id
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.update_transaction_with_items(
  p_transaction_id uuid,
  p_order_channel text,
  p_payment_method text,
  p_transaction_at timestamptz,
  p_notes text,
  p_items jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id uuid;
  v_total integer := 0;
  v_item jsonb;
  v_item_id uuid;
  v_menu_id uuid;
  v_qty integer;
  v_menu_record record;
  v_name_snap text;
  v_price_snap integer;
  v_subtotal integer;
  v_existing_snapshot jsonb;
BEGIN
  v_admin_id := auth.uid();
  IF v_admin_id IS NULL OR NOT public.is_admin() THEN
    RAISE EXCEPTION 'Akses ditolak: hanya admin yang dapat mengubah transaksi.';
  END IF;

  IF p_transaction_id IS NULL THEN
    RAISE EXCEPTION 'ID transaksi wajib diisi.';
  END IF;

  PERFORM 1 FROM public.transactions WHERE id = p_transaction_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Transaksi tidak ditemukan.';
  END IF;

  IF p_order_channel NOT IN ('Datang langsung', 'WhatsApp', 'GrabFood', 'GoFood', 'ShopeeFood') THEN
    RAISE EXCEPTION 'Kanal pesanan tidak valid.';
  END IF;

  IF p_payment_method NOT IN ('Cash', 'QRIS') THEN
    RAISE EXCEPTION 'Metode pembayaran tidak valid.';
  END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Transaksi harus memiliki minimal satu item pesanan.';
  END IF;

  -- Simpan snapshot item lama sebelum diganti agar harga historis item lama tetap terjaga
  SELECT COALESCE(
    jsonb_object_agg(
      ti.id::text,
      jsonb_build_object(
        'menu_id', ti.menu_id,
        'menu_name_snapshot', ti.menu_name_snapshot,
        'unit_price_snapshot', ti.unit_price_snapshot
      )
    ),
    '{}'::jsonb
  )
  INTO v_existing_snapshot
  FROM public.transaction_items ti
  WHERE ti.transaction_id = p_transaction_id;

  DELETE FROM public.transaction_items WHERE transaction_id = p_transaction_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_item_id := NULLIF(v_item->>'item_id', '')::uuid;
    v_menu_id := NULLIF(v_item->>'menu_id', '')::uuid;
    v_qty := (v_item->>'quantity')::integer;

    IF v_qty IS NULL OR v_qty <= 0 THEN
      RAISE EXCEPTION 'Jumlah setiap item harus berupa angka positif.';
    END IF;

    IF v_item_id IS NOT NULL AND v_existing_snapshot ? (v_item_id::text) THEN
      v_menu_id := NULLIF((v_existing_snapshot->(v_item_id::text)->>'menu_id'), '')::uuid;
      v_name_snap := v_existing_snapshot->(v_item_id::text)->>'menu_name_snapshot';
      v_price_snap := (v_existing_snapshot->(v_item_id::text)->>'unit_price_snapshot')::integer;
    ELSE
      IF v_menu_id IS NULL THEN
        RAISE EXCEPTION 'Menu tidak valid.';
      END IF;

      SELECT id, name, price
      INTO v_menu_record
      FROM public.menus
      WHERE id = v_menu_id;

      IF NOT FOUND THEN
        RAISE EXCEPTION 'Menu tidak ditemukan.';
      END IF;

      v_name_snap := v_menu_record.name;
      v_price_snap := v_menu_record.price;
    END IF;

    v_subtotal := v_price_snap * v_qty;
    v_total := v_total + v_subtotal;

    INSERT INTO public.transaction_items (
      transaction_id,
      menu_id,
      menu_name_snapshot,
      unit_price_snapshot,
      quantity,
      subtotal
    ) VALUES (
      p_transaction_id,
      v_menu_id,
      v_name_snap,
      v_price_snap,
      v_qty,
      v_subtotal
    );
  END LOOP;

  UPDATE public.transactions
  SET
    order_channel = p_order_channel,
    payment_method = p_payment_method,
    transaction_at = COALESCE(p_transaction_at, transaction_at),
    notes = COALESCE(trim(p_notes), ''),
    total_amount = v_total
  WHERE id = p_transaction_id;

  RETURN (
    SELECT jsonb_build_object(
      'id', t.id,
      'transaction_code', t.transaction_code,
      'order_channel', t.order_channel,
      'payment_method', t.payment_method,
      'total_amount', t.total_amount,
      'notes', t.notes,
      'transaction_at', t.transaction_at
    )
    FROM public.transactions t
    WHERE t.id = p_transaction_id
  );
END;
$$;

REVOKE ALL ON FUNCTION public.create_transaction_with_items(text, text, timestamptz, text, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_transaction_with_items(text, text, timestamptz, text, jsonb) TO authenticated;

REVOKE ALL ON FUNCTION public.update_transaction_with_items(uuid, text, text, timestamptz, text, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_transaction_with_items(uuid, text, text, timestamptz, text, jsonb) TO authenticated;

-- ----------------------------------------------------------------------------
-- 11. PANDUAN PEMBUATAN AKUN ADMIN MANUAL (JALANKAN SETELAH USER DIBUAT DI AUTH)
-- ----------------------------------------------------------------------------
-- 1) Buat user admin di Supabase Dashboard -> Authentication -> Users -> Add user
-- 2) Jalankan query di bawah ini (ganti email sesuai akun admin yang dibuat):
--
-- INSERT INTO public.profiles (id, email, full_name, role, warung_name, warung_address)
-- SELECT id, email, 'Bu Watik', 'admin', 'Warung Uleg Bu Watik', 'Ngaliyan, Semarang'
-- FROM auth.users
-- WHERE email = 'admin@warunguleg.com'
-- ON CONFLICT (id) DO UPDATE SET role = 'admin';
