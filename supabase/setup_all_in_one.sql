-- ============================================================================
-- NAINA STORE â€” Complete PostgreSQL Schema, Functions, Triggers, RLS & Storage
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Sequence for human-readable order numbers
CREATE SEQUENCE IF NOT EXISTS public.order_number_seq START 1001;

-- ============================================================================
-- 1. TABLES
-- ============================================================================

-- 1.1 Profiles
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  phone TEXT DEFAULT '',
  email TEXT DEFAULT '',
  role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1.2 Shop Settings
CREATE TABLE IF NOT EXISTS public.shop_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_name TEXT NOT NULL DEFAULT 'NAINA STORE',
  logo_url TEXT DEFAULT '',
  logo_path TEXT DEFAULT '',
  favicon_url TEXT DEFAULT '',
  favicon_path TEXT DEFAULT '',
  tagline TEXT NOT NULL DEFAULT 'Fresh Choices, Every Day.',
  description TEXT NOT NULL DEFAULT 'Your trusted neighborhood grocery store delivering farm-fresh produce, grains, spices, dairy, and daily household essentials.',
  phone TEXT NOT NULL DEFAULT '+91 98765 43210',
  whatsapp_number TEXT NOT NULL DEFAULT '919876543210',
  email TEXT NOT NULL DEFAULT 'hello@nainastore.com',
  address TEXT NOT NULL DEFAULT '12 Market Road, Green Park',
  city TEXT NOT NULL DEFAULT 'Bengaluru',
  state TEXT NOT NULL DEFAULT 'Karnataka',
  postal_code TEXT NOT NULL DEFAULT '560001',
  opening_time TEXT NOT NULL DEFAULT '07:00',
  closing_time TEXT NOT NULL DEFAULT '21:30',
  working_days TEXT NOT NULL DEFAULT 'Monday â€“ Sunday',
  social_links JSONB NOT NULL DEFAULT '{"instagram":"","facebook":"","twitter":""}'::jsonb,
  colors JSONB NOT NULL DEFAULT '{"primary":"#234B36","beige":"#F1E8D5","earth":"#A47752","softGreen":"#DCE8D9","darkText":"#26352B"}'::jsonb,
  website_title TEXT NOT NULL DEFAULT 'NAINA STORE â€” Fresh Choices, Every Day.',
  website_description TEXT NOT NULL DEFAULT 'Shop fresh groceries, grains, spices, oils, dairy, and daily essentials online from NAINA STORE with Cash on Delivery and WhatsApp ordering.',
  footer_text TEXT NOT NULL DEFAULT 'Â© 2026 NAINA STORE. Fresh Choices, Every Day. All rights reserved.',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1.3 Categories
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT DEFAULT '',
  image_url TEXT DEFAULT '',
  image_path TEXT DEFAULT '',
  icon_name TEXT DEFAULT 'ShoppingBasket',
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1.4 Products
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT DEFAULT '',
  price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
  unit TEXT NOT NULL DEFAULT 'kg',
  stock_quantity NUMERIC(10, 3) NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
  low_stock_threshold NUMERIC(10, 3) NOT NULL DEFAULT 5 CHECK (low_stock_threshold >= 0),
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  is_bestseller BOOLEAN NOT NULL DEFAULT FALSE,
  is_new_arrival BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1.5 Product Images
CREATE TABLE IF NOT EXISTS public.product_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  display_order INTEGER NOT NULL DEFAULT 0,
  source_provider TEXT NOT NULL DEFAULT 'upload',
  source_image_id TEXT NOT NULL DEFAULT '',
  source_url TEXT NOT NULL DEFAULT '',
  attribution TEXT NOT NULL DEFAULT '',
  imported_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1.6 Homepage Sections
CREATE TABLE IF NOT EXISTS public.homepage_sections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  section_key TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  subtitle TEXT DEFAULT '',
  section_type TEXT NOT NULL CHECK (
    section_type IN (
      'hero',
      'intro',
      'categories',
      'featured',
      'bestsellers',
      'new_arrivals',
      'offers',
      'why_choose',
      'contact',
      'custom_promo'
    )
  ),
  content JSONB NOT NULL DEFAULT '{}'::jsonb,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1.7 Banners
CREATE TABLE IF NOT EXISTS public.banners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  subtitle TEXT DEFAULT '',
  image_url TEXT DEFAULT '',
  storage_path TEXT DEFAULT '',
  button_text TEXT DEFAULT 'Shop Now',
  button_link TEXT DEFAULT '/products',
  placement TEXT NOT NULL DEFAULT 'hero' CHECK (placement IN ('hero', 'promo', 'offer')),
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1.8 Offers & Discounts
CREATE TABLE IF NOT EXISTS public.offers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT DEFAULT '',
  discount_type TEXT NOT NULL CHECK (discount_type IN ('percentage', 'fixed')),
  discount_value NUMERIC(10, 2) NOT NULL CHECK (discount_value > 0),
  applicable_product_ids UUID[] NOT NULL DEFAULT '{}',
  applicable_category_ids UUID[] NOT NULL DEFAULT '{}',
  min_order_amount NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (min_order_amount >= 0),
  start_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  end_date TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '30 days'),
  banner_url TEXT DEFAULT '',
  banner_path TEXT DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1.9 Delivery Settings
CREATE TABLE IF NOT EXISTS public.delivery_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  delivery_charge NUMERIC(10, 2) NOT NULL DEFAULT 30.00 CHECK (delivery_charge >= 0),
  free_delivery_threshold NUMERIC(10, 2) NOT NULL DEFAULT 500.00 CHECK (free_delivery_threshold >= 0),
  min_order_amount NUMERIC(10, 2) NOT NULL DEFAULT 100.00 CHECK (min_order_amount >= 0),
  is_delivery_available BOOLEAN NOT NULL DEFAULT TRUE,
  delivery_areas TEXT[] NOT NULL DEFAULT ARRAY['Green Park', 'Market Road', 'Indiranagar', 'Koramangala'],
  estimated_delivery_text TEXT NOT NULL DEFAULT 'Same-day delivery within 60â€“90 minutes',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1.10 Addresses
CREATE TABLE IF NOT EXISTS public.addresses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  label TEXT NOT NULL DEFAULT 'Home',
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  address_line TEXT NOT NULL,
  area TEXT NOT NULL DEFAULT '',
  landmark TEXT DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  postal_code TEXT DEFAULT '',
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1.11 Orders
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT NOT NULL UNIQUE,
  customer_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  access_token TEXT NOT NULL UNIQUE DEFAULT replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  customer_email TEXT DEFAULT '',
  delivery_address TEXT NOT NULL,
  area_locality TEXT NOT NULL DEFAULT '',
  landmark TEXT DEFAULT '',
  delivery_instructions TEXT DEFAULT '',
  order_source TEXT NOT NULL DEFAULT 'website' CHECK (order_source IN ('website', 'whatsapp')),
  subtotal NUMERIC(10, 2) NOT NULL CHECK (subtotal >= 0),
  delivery_charge NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (delivery_charge >= 0),
  discount_amount NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
  offer_id UUID REFERENCES public.offers(id) ON DELETE SET NULL,
  grand_total NUMERIC(10, 2) NOT NULL CHECK (grand_total >= 0),
  payment_method TEXT NOT NULL DEFAULT 'COD' CHECK (payment_method = 'COD'),
  payment_status TEXT NOT NULL DEFAULT 'Pending' CHECK (payment_status IN ('Pending', 'Paid', 'Failed', 'Cancelled')),
  order_status TEXT NOT NULL DEFAULT 'Pending' CHECK (
    order_status IN ('Pending', 'Confirmed', 'Preparing', 'Out for Delivery', 'Delivered', 'Cancelled')
  ),
  stock_deducted BOOLEAN NOT NULL DEFAULT TRUE,
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1.12 Order Items (Price & Name Snapshots)
CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,
  unit_price NUMERIC(10, 2) NOT NULL CHECK (unit_price >= 0),
  unit TEXT NOT NULL,
  quantity NUMERIC(10, 3) NOT NULL CHECK (quantity > 0),
  line_total NUMERIC(10, 2) NOT NULL CHECK (line_total >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1.13 Order Status History
CREATE TABLE IF NOT EXISTS public.order_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  previous_status TEXT,
  new_status TEXT NOT NULL,
  note TEXT DEFAULT '',
  changed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1.14 Message Conversations
CREATE TABLE IF NOT EXISTS public.message_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  guest_token TEXT UNIQUE,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL DEFAULT '',
  customer_email TEXT DEFAULT '',
  subject TEXT NOT NULL DEFAULT 'Store Enquiry',
  related_order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  last_message_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  unread_by_admin INTEGER NOT NULL DEFAULT 0,
  unread_by_customer INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1.15 Messages
CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.message_conversations(id) ON DELETE CASCADE,
  sender_role TEXT NOT NULL CHECK (sender_role IN ('customer', 'admin')),
  sender_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  body TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1.16 Admin Activity Logs
CREATE TABLE IF NOT EXISTS public.admin_activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  admin_email TEXT DEFAULT '',
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT DEFAULT '',
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 2. INDEXES
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_categories_order ON public.categories(display_order, is_active);
CREATE INDEX IF NOT EXISTS idx_products_category ON public.products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_flags ON public.products(is_available, is_featured, is_bestseller, is_new_arrival);
CREATE INDEX IF NOT EXISTS idx_product_images_product ON public.product_images(product_id, is_primary, display_order);
CREATE INDEX IF NOT EXISTS idx_orders_customer ON public.orders(customer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(order_status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_token ON public.orders(access_token);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON public.order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_history_order ON public.order_status_history(order_id, created_at);
CREATE INDEX IF NOT EXISTS idx_conversations_customer ON public.message_conversations(customer_id, last_message_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_conversation ON public.messages(conversation_id, created_at);
CREATE INDEX IF NOT EXISTS idx_activity_logs_created ON public.admin_activity_logs(created_at DESC);

-- ============================================================================
-- 3. HELPER FUNCTIONS & TRIGGERS
-- ============================================================================

CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- Attach updated_at triggers
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'profiles', 'shop_settings', 'categories', 'products', 'homepage_sections',
    'banners', 'offers', 'delivery_settings', 'addresses', 'orders', 'message_conversations'
  ] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS set_updated_at ON public.%I;', tbl);
    EXECUTE format('CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();', tbl);
  END LOOP;
END;
$$;

-- Automatically create a profile when a new auth user signs up (always customer role!)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, phone, email, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'phone', ''),
    COALESCE(NEW.email, ''),
    'customer'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Trusted admin check function (used in RLS and RPCs)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'
      AND is_active = TRUE
  );
$$;

-- Prevent customers from escalating their own role in profiles
CREATE OR REPLACE FUNCTION public.prevent_role_escalation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Unauthorized: cannot change user role';
  END IF;
  IF NEW.is_active IS DISTINCT FROM OLD.is_active AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Unauthorized: cannot change account active status';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_role_escalation ON public.profiles;
CREATE TRIGGER trg_prevent_role_escalation
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_role_escalation();

-- ============================================================================
-- 4. SECURE ORDER & INVENTORY RPC FUNCTIONS
-- ============================================================================

-- Place a COD order atomically with authoritative DB pricing & stock locking
CREATE OR REPLACE FUNCTION public.place_cod_order(
  p_customer_name TEXT,
  p_customer_phone TEXT,
  p_customer_email TEXT DEFAULT '',
  p_delivery_address TEXT DEFAULT '',
  p_area_locality TEXT DEFAULT '',
  p_landmark TEXT DEFAULT '',
  p_delivery_instructions TEXT DEFAULT '',
  p_items JSONB DEFAULT '[]'::jsonb,
  p_offer_id UUID DEFAULT NULL,
  p_order_source TEXT DEFAULT 'website'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_item JSONB;
  v_product_id UUID;
  v_qty NUMERIC(10, 3);
  v_product RECORD;
  v_line_total NUMERIC(10, 2);
  v_subtotal NUMERIC(10, 2) := 0;
  v_delivery RECORD;
  v_delivery_charge NUMERIC(10, 2) := 0;
  v_offer RECORD;
  v_discount_amount NUMERIC(10, 2) := 0;
  v_eligible_subtotal NUMERIC(10, 2) := 0;
  v_grand_total NUMERIC(10, 2) := 0;
  v_order_id UUID;
  v_order_number TEXT;
  v_access_token TEXT;
  v_seq BIGINT;
  v_source TEXT;
  v_customer_id UUID;
BEGIN
  -- Basic input validation
  IF COALESCE(TRIM(p_customer_name), '') = '' THEN
    RAISE EXCEPTION 'Customer name is required';
  END IF;
  IF COALESCE(TRIM(p_customer_phone), '') = '' THEN
    RAISE EXCEPTION 'Mobile number is required';
  END IF;
  IF COALESCE(TRIM(p_delivery_address), '') = '' THEN
    RAISE EXCEPTION 'Delivery address is required';
  END IF;
  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Cart cannot be empty';
  END IF;

  v_source := CASE WHEN p_order_source = 'whatsapp' AND public.is_admin() THEN 'whatsapp' ELSE 'website' END;
  v_customer_id := CASE WHEN v_source = 'website' THEN auth.uid() ELSE NULL END;

  -- Lock & validate all products first
  CREATE TEMP TABLE IF NOT EXISTS tmp_order_lines (
    product_id UUID,
    category_id UUID,
    product_name TEXT,
    unit_price NUMERIC(10, 2),
    unit TEXT,
    quantity NUMERIC(10, 3),
    line_total NUMERIC(10, 2)
  ) ON COMMIT DROP;
  DELETE FROM tmp_order_lines;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items) LOOP
    v_product_id := (v_item->>'product_id')::UUID;
    v_qty := (v_item->>'quantity')::NUMERIC(10, 3);

    IF v_qty IS NULL OR v_qty <= 0 THEN
      RAISE EXCEPTION 'Quantity must be greater than zero';
    END IF;

    SELECT * INTO v_product
    FROM public.products
    WHERE id = v_product_id
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Product not found: %', v_product_id;
    END IF;
    IF NOT v_product.is_available THEN
      RAISE EXCEPTION 'Product "%" is currently unavailable', v_product.name;
    END IF;
    IF v_product.stock_quantity < v_qty THEN
      RAISE EXCEPTION 'Insufficient stock for "%". Available: % %', v_product.name, v_product.stock_quantity, v_product.unit;
    END IF;

    v_line_total := ROUND(v_product.price * v_qty, 2);
    v_subtotal := v_subtotal + v_line_total;

    INSERT INTO tmp_order_lines (product_id, category_id, product_name, unit_price, unit, quantity, line_total)
    VALUES (v_product.id, v_product.category_id, v_product.name, v_product.price, v_product.unit, v_qty, v_line_total);
  END LOOP;

  -- Load authoritative delivery settings
  SELECT * INTO v_delivery FROM public.delivery_settings LIMIT 1;
  IF FOUND THEN
    IF NOT v_delivery.is_delivery_available THEN
      RAISE EXCEPTION 'Delivery is currently paused by the store';
    END IF;
    IF v_subtotal < v_delivery.min_order_amount THEN
      RAISE EXCEPTION 'Minimum order amount is â‚¹%', v_delivery.min_order_amount;
    END IF;
    IF v_delivery.free_delivery_threshold > 0 AND v_subtotal >= v_delivery.free_delivery_threshold THEN
      v_delivery_charge := 0;
    ELSE
      v_delivery_charge := v_delivery.delivery_charge;
    END IF;
  END IF;

  -- Validate optional offer server-side
  IF p_offer_id IS NOT NULL THEN
    SELECT * INTO v_offer
    FROM public.offers
    WHERE id = p_offer_id
      AND is_active = TRUE
      AND NOW() BETWEEN start_date AND end_date;

    IF FOUND AND v_subtotal >= v_offer.min_order_amount THEN
      IF array_length(v_offer.applicable_product_ids, 1) IS NULL
         AND array_length(v_offer.applicable_category_ids, 1) IS NULL THEN
        v_eligible_subtotal := v_subtotal;
      ELSE
        SELECT COALESCE(SUM(line_total), 0) INTO v_eligible_subtotal
        FROM tmp_order_lines
        WHERE product_id = ANY(v_offer.applicable_product_ids)
           OR category_id = ANY(v_offer.applicable_category_ids);
      END IF;

      IF v_eligible_subtotal > 0 THEN
        IF v_offer.discount_type = 'percentage' THEN
          v_discount_amount := ROUND((v_eligible_subtotal * LEAST(v_offer.discount_value, 100)) / 100.0, 2);
        ELSE
          v_discount_amount := LEAST(v_offer.discount_value, v_eligible_subtotal);
        END IF;
      END IF;
    END IF;
  END IF;

  v_grand_total := GREATEST(0, v_subtotal + v_delivery_charge - v_discount_amount);

  -- Generate order number & cryptographic guest access token
  v_seq := nextval('public.order_number_seq');
  v_order_number := 'NS-' || to_char(NOW(), 'YYYYMMDD') || '-' || lpad(v_seq::text, 4, '0');
  v_access_token := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');

  INSERT INTO public.orders (
    order_number, customer_id, access_token, customer_name, customer_phone, customer_email,
    delivery_address, area_locality, landmark, delivery_instructions, order_source,
    subtotal, delivery_charge, discount_amount, offer_id, grand_total,
    payment_method, payment_status, order_status, stock_deducted
  )
  VALUES (
    v_order_number, v_customer_id, v_access_token, TRIM(p_customer_name), TRIM(p_customer_phone),
    COALESCE(TRIM(p_customer_email), ''), TRIM(p_delivery_address), COALESCE(TRIM(p_area_locality), ''),
    COALESCE(TRIM(p_landmark), ''), COALESCE(TRIM(p_delivery_instructions), ''), v_source,
    v_subtotal, v_delivery_charge, v_discount_amount, CASE WHEN v_discount_amount > 0 THEN p_offer_id ELSE NULL END,
    v_grand_total, 'COD', 'Pending', 'Pending', TRUE
  )
  RETURNING id INTO v_order_id;

  -- Insert order items & deduct stock
  INSERT INTO public.order_items (order_id, product_id, product_name, unit_price, unit, quantity, line_total)
  SELECT v_order_id, product_id, product_name, unit_price, unit, quantity, line_total
  FROM tmp_order_lines;

  UPDATE public.products p
  SET stock_quantity = p.stock_quantity - t.quantity
  FROM tmp_order_lines t
  WHERE p.id = t.product_id;

  -- Initial status history
  INSERT INTO public.order_status_history (order_id, previous_status, new_status, note, changed_by)
  VALUES (v_order_id, NULL, 'Pending', 'Order placed (' || v_source || ', Cash on Delivery)', auth.uid());

  RETURN jsonb_build_object(
    'order_id', v_order_id,
    'order_number', v_order_number,
    'access_token', v_access_token,
    'subtotal', v_subtotal,
    'delivery_charge', v_delivery_charge,
    'discount_amount', v_discount_amount,
    'grand_total', v_grand_total,
    'order_status', 'Pending',
    'payment_method', 'COD'
  );
END;
$$;

-- Securely fetch an order for guest or authenticated customer
CREATE OR REPLACE FUNCTION public.get_order_by_token(
  p_order_id UUID,
  p_access_token TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order RECORD;
  v_items JSONB;
  v_history JSONB;
BEGIN
  SELECT * INTO v_order FROM public.orders WHERE id = p_order_id;
  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  IF NOT (
    public.is_admin()
    OR (auth.uid() IS NOT NULL AND v_order.customer_id = auth.uid())
    OR (p_access_token IS NOT NULL AND v_order.access_token = p_access_token)
  ) THEN
    RAISE EXCEPTION 'Access denied for this order';
  END IF;

  SELECT COALESCE(jsonb_agg(to_jsonb(oi.*) ORDER BY oi.created_at), '[]'::jsonb)
  INTO v_items
  FROM public.order_items oi
  WHERE oi.order_id = p_order_id;

  SELECT COALESCE(jsonb_agg(to_jsonb(h.*) ORDER BY h.created_at), '[]'::jsonb)
  INTO v_history
  FROM public.order_status_history h
  WHERE h.order_id = p_order_id;

  RETURN jsonb_build_object(
    'order', to_jsonb(v_order),
    'items', v_items,
    'history', v_history
  );
END;
$$;

-- Admin-only order status & payment update with automatic stock restoration on cancellation
CREATE OR REPLACE FUNCTION public.admin_update_order_status(
  p_order_id UUID,
  p_new_status TEXT,
  p_note TEXT DEFAULT '',
  p_payment_status TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order RECORD;
  v_item RECORD;
  v_admin_email TEXT;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Unauthorized: admin access required';
  END IF;

  SELECT * INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found';
  END IF;

  -- Restore stock if moving into Cancelled while stock was deducted
  IF p_new_status = 'Cancelled' AND v_order.order_status <> 'Cancelled' AND v_order.stock_deducted THEN
    FOR v_item IN SELECT * FROM public.order_items WHERE order_id = p_order_id LOOP
      IF v_item.product_id IS NOT NULL THEN
        UPDATE public.products
        SET stock_quantity = stock_quantity + v_item.quantity
        WHERE id = v_item.product_id;
      END IF;
    END LOOP;

    UPDATE public.orders
    SET stock_deducted = FALSE,
        payment_status = CASE WHEN p_payment_status IS NOT NULL THEN p_payment_status ELSE 'Cancelled' END
    WHERE id = p_order_id;
  END IF;

  UPDATE public.orders
  SET order_status = p_new_status,
      payment_status = COALESCE(p_payment_status, payment_status)
  WHERE id = p_order_id;

  IF p_new_status IS DISTINCT FROM v_order.order_status OR COALESCE(p_note, '') <> '' THEN
    INSERT INTO public.order_status_history (order_id, previous_status, new_status, note, changed_by)
    VALUES (p_order_id, v_order.order_status, p_new_status, COALESCE(p_note, ''), auth.uid());
  END IF;

  SELECT email INTO v_admin_email FROM public.profiles WHERE id = auth.uid();

  INSERT INTO public.admin_activity_logs (admin_id, admin_email, action, entity_type, entity_id, details)
  VALUES (
    auth.uid(),
    COALESCE(v_admin_email, ''),
    'order_status_updated',
    'order',
    v_order.order_number,
    jsonb_build_object('from', v_order.order_status, 'to', p_new_status, 'note', COALESCE(p_note, ''))
  );

  RETURN jsonb_build_object('success', TRUE, 'order_id', p_order_id, 'order_status', p_new_status);
END;
$$;

-- Guest & authenticated messaging helpers
CREATE OR REPLACE FUNCTION public.create_customer_conversation(
  p_customer_name TEXT,
  p_customer_phone TEXT DEFAULT '',
  p_customer_email TEXT DEFAULT '',
  p_subject TEXT DEFAULT 'Store Enquiry',
  p_initial_message TEXT DEFAULT '',
  p_related_order_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_conv_id UUID;
  v_guest_token TEXT;
BEGIN
  IF COALESCE(TRIM(p_customer_name), '') = '' OR COALESCE(TRIM(p_initial_message), '') = '' THEN
    RAISE EXCEPTION 'Name and message are required';
  END IF;

  v_guest_token := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');

  INSERT INTO public.message_conversations (
    customer_id, guest_token, customer_name, customer_phone, customer_email,
    subject, related_order_id, unread_by_admin, last_message_at
  )
  VALUES (
    auth.uid(), v_guest_token, TRIM(p_customer_name), COALESCE(TRIM(p_customer_phone), ''),
    COALESCE(TRIM(p_customer_email), ''), COALESCE(NULLIF(TRIM(p_subject), ''), 'Store Enquiry'),
    p_related_order_id, 1, NOW()
  )
  RETURNING id INTO v_conv_id;

  INSERT INTO public.messages (conversation_id, sender_role, sender_id, body)
  VALUES (v_conv_id, 'customer', auth.uid(), TRIM(p_initial_message));

  RETURN jsonb_build_object('conversation_id', v_conv_id, 'guest_token', v_guest_token);
END;
$$;

CREATE OR REPLACE FUNCTION public.get_guest_conversation(
  p_conversation_id UUID,
  p_guest_token TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_conv RECORD;
  v_msgs JSONB;
BEGIN
  SELECT * INTO v_conv FROM public.message_conversations WHERE id = p_conversation_id;
  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  IF NOT (
    public.is_admin()
    OR (auth.uid() IS NOT NULL AND v_conv.customer_id = auth.uid())
    OR (p_guest_token IS NOT NULL AND v_conv.guest_token = p_guest_token)
  ) THEN
    RAISE EXCEPTION 'Unauthorized conversation access';
  END IF;

  SELECT COALESCE(jsonb_agg(to_jsonb(m.*) ORDER BY m.created_at), '[]'::jsonb)
  INTO v_msgs
  FROM public.messages m
  WHERE m.conversation_id = p_conversation_id;

  RETURN jsonb_build_object('conversation', to_jsonb(v_conv), 'messages', v_msgs);
END;
$$;

CREATE OR REPLACE FUNCTION public.send_guest_message(
  p_conversation_id UUID,
  p_guest_token TEXT,
  p_body TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_conv RECORD;
  v_msg RECORD;
BEGIN
  IF COALESCE(TRIM(p_body), '') = '' THEN
    RAISE EXCEPTION 'Message cannot be empty';
  END IF;

  SELECT * INTO v_conv FROM public.message_conversations WHERE id = p_conversation_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Conversation not found';
  END IF;

  IF NOT (
    (auth.uid() IS NOT NULL AND v_conv.customer_id = auth.uid())
    OR (p_guest_token IS NOT NULL AND v_conv.guest_token = p_guest_token)
  ) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  INSERT INTO public.messages (conversation_id, sender_role, sender_id, body)
  VALUES (p_conversation_id, 'customer', auth.uid(), TRIM(p_body))
  RETURNING * INTO v_msg;

  UPDATE public.message_conversations
  SET last_message_at = NOW(),
      unread_by_admin = unread_by_admin + 1
  WHERE id = p_conversation_id;

  RETURN to_jsonb(v_msg);
END;
$$;

-- ============================================================================
-- 5. ROW LEVEL SECURITY (RLS)
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shop_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.homepage_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.banners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.message_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_activity_logs ENABLE ROW LEVEL SECURITY;

-- Profiles
CREATE POLICY "Users read own profile or admin reads all"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id OR public.is_admin());

CREATE POLICY "Users update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (auth.uid() = id OR public.is_admin());

-- Shop Settings
CREATE POLICY "Public reads active shop settings"
  ON public.shop_settings FOR SELECT
  USING (is_active = TRUE OR public.is_admin());

CREATE POLICY "Admin manages shop settings"
  ON public.shop_settings FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Categories
CREATE POLICY "Public reads active categories"
  ON public.categories FOR SELECT
  USING (is_active = TRUE OR public.is_admin());

CREATE POLICY "Admin manages categories"
  ON public.categories FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Products
CREATE POLICY "Public reads products"
  ON public.products FOR SELECT
  USING (is_available = TRUE OR public.is_admin());

CREATE POLICY "Admin manages products"
  ON public.products FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Product Images
CREATE POLICY "Public reads product images"
  ON public.product_images FOR SELECT
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = product_id AND p.is_available = TRUE
    )
  );

CREATE POLICY "Admin manages product images"
  ON public.product_images FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Homepage Sections
CREATE POLICY "Public reads enabled homepage sections"
  ON public.homepage_sections FOR SELECT
  USING (is_enabled = TRUE OR public.is_admin());

CREATE POLICY "Admin manages homepage sections"
  ON public.homepage_sections FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Banners
CREATE POLICY "Public reads active banners"
  ON public.banners FOR SELECT
  USING (is_active = TRUE OR public.is_admin());

CREATE POLICY "Admin manages banners"
  ON public.banners FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Offers
CREATE POLICY "Public reads active offers"
  ON public.offers FOR SELECT
  USING (
    public.is_admin()
    OR (is_active = TRUE AND NOW() BETWEEN start_date AND end_date)
  );

CREATE POLICY "Admin manages offers"
  ON public.offers FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Delivery Settings
CREATE POLICY "Public reads delivery settings"
  ON public.delivery_settings FOR SELECT
  USING (TRUE);

CREATE POLICY "Admin manages delivery settings"
  ON public.delivery_settings FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Addresses
CREATE POLICY "Users manage own addresses"
  ON public.addresses FOR ALL
  USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

-- Orders (guests read via secure get_order_by_token RPC, logged-in users read own orders)
CREATE POLICY "Customers read own orders and admin reads all"
  ON public.orders FOR SELECT
  USING (
    public.is_admin()
    OR (auth.uid() IS NOT NULL AND customer_id = auth.uid())
  );

CREATE POLICY "Admin updates or deletes orders"
  ON public.orders FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Order Items
CREATE POLICY "Customers read own order items and admin reads all"
  ON public.order_items FOR SELECT
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id AND auth.uid() IS NOT NULL AND o.customer_id = auth.uid()
    )
  );

CREATE POLICY "Admin manages order items"
  ON public.order_items FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Order Status History
CREATE POLICY "Customers read own order history and admin reads all"
  ON public.order_status_history FOR SELECT
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id AND auth.uid() IS NOT NULL AND o.customer_id = auth.uid()
    )
  );

CREATE POLICY "Admin manages order status history"
  ON public.order_status_history FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Conversations & Messages
CREATE POLICY "Customers read own conversations and admin reads all"
  ON public.message_conversations FOR SELECT
  USING (
    public.is_admin()
    OR (auth.uid() IS NOT NULL AND customer_id = auth.uid())
  );

CREATE POLICY "Admin manages conversations"
  ON public.message_conversations FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Customers read own messages and admin reads all"
  ON public.messages FOR SELECT
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.message_conversations c
      WHERE c.id = conversation_id AND auth.uid() IS NOT NULL AND c.customer_id = auth.uid()
    )
  );

CREATE POLICY "Authenticated customers insert into own conversations"
  ON public.messages FOR INSERT
  WITH CHECK (
    public.is_admin()
    OR (
      sender_role = 'customer'
      AND EXISTS (
        SELECT 1 FROM public.message_conversations c
        WHERE c.id = conversation_id AND auth.uid() IS NOT NULL AND c.customer_id = auth.uid()
      )
    )
  );

CREATE POLICY "Admin manages all messages"
  ON public.messages FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Admin Activity Logs
CREATE POLICY "Admin reads and writes activity logs"
  ON public.admin_activity_logs FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ============================================================================
-- 6. REALTIME PUBLICATION
-- ============================================================================

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.message_conversations;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
  END IF;
END;
$$;

-- ============================================================================
-- 7. STORAGE BUCKETS & POLICIES
-- ============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('shop-assets', 'shop-assets', TRUE, 5242880, ARRAY['image/jpeg','image/png','image/webp','image/gif','image/svg+xml','image/x-icon']),
  ('product-images', 'product-images', TRUE, 5242880, ARRAY['image/jpeg','image/png','image/webp','image/gif']),
  ('category-images', 'category-images', TRUE, 5242880, ARRAY['image/jpeg','image/png','image/webp','image/gif']),
  ('promotional-banners', 'promotional-banners', TRUE, 5242880, ARRAY['image/jpeg','image/png','image/webp','image/gif'])
ON CONFLICT (id) DO NOTHING;

-- Public read access for storefront buckets
DROP POLICY IF EXISTS "Public read store images" ON storage.objects;
CREATE POLICY "Public read store images"
  ON storage.objects FOR SELECT
  USING (bucket_id IN ('shop-assets', 'product-images', 'category-images', 'promotional-banners'));

-- Admin-only upload/update/delete
DROP POLICY IF EXISTS "Admin upload store images" ON storage.objects;
CREATE POLICY "Admin upload store images"
  ON storage.objects FOR INSERT
  WITH CHECK (
    public.is_admin()
    AND bucket_id IN ('shop-assets', 'product-images', 'category-images', 'promotional-banners')
  );

DROP POLICY IF EXISTS "Admin update store images" ON storage.objects;
CREATE POLICY "Admin update store images"
  ON storage.objects FOR UPDATE
  USING (
    public.is_admin()
    AND bucket_id IN ('shop-assets', 'product-images', 'category-images', 'promotional-banners')
  );

DROP POLICY IF EXISTS "Admin delete store images" ON storage.objects;
CREATE POLICY "Admin delete store images"
  ON storage.objects FOR DELETE
  USING (
    public.is_admin()
    AND bucket_id IN ('shop-assets', 'product-images', 'category-images', 'promotional-banners')
  );

-- ============================================================================
-- 8. SCHEMA, TABLE, SEQUENCE & RPC GRANTS (RLS STILL ENFORCES ACCESS)
-- ============================================================================

GRANT USAGE ON SCHEMA public TO anon, authenticated;

GRANT SELECT ON
  public.shop_settings,
  public.categories,
  public.products,
  public.product_images,
  public.homepage_sections,
  public.banners,
  public.offers,
  public.delivery_settings
TO anon, authenticated;

GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;

GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.place_cod_order(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, JSONB, UUID, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_order_by_token(UUID, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_update_order_status(UUID, TEXT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_customer_conversation(TEXT, TEXT, TEXT, TEXT, TEXT, UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_guest_conversation(UUID, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.send_guest_message(UUID, TEXT, TEXT) TO anon, authenticated;

-- ============================================================================
-- NAINA STORE â€” Initial Seed Data
-- ============================================================================
-- Run this after 001_initial_schema.sql in Supabase SQL Editor.
-- To promote your first admin user after creating them in Supabase Auth:
--   UPDATE public.profiles SET role = 'admin' WHERE email = 'your-admin@example.com';

-- 1. Default Shop Settings
INSERT INTO public.shop_settings (
  shop_name, tagline, description, phone, whatsapp_number, email,
  address, city, state, postal_code, opening_time, closing_time, working_days,
  website_title, website_description, footer_text
)
SELECT
  'NAINA STORE',
  'Fresh Choices, Every Day.',
  'Your neighborhood online grocery store offering farm-fresh produce, handpicked grains, cold-pressed oils, aromatic spices, dairy, and everyday essentials.',
  '+91 98765 43210',
  '919876543210',
  'hello@nainastore.com',
  '12 Market Road, Green Park',
  'Bengaluru',
  'Karnataka',
  '560001',
  '07:00',
  '21:30',
  'Monday â€“ Sunday',
  'NAINA STORE â€” Fresh Choices, Every Day.',
  'Shop fresh groceries, grains, spices, oils, dairy, and daily essentials online from NAINA STORE with Cash on Delivery and WhatsApp ordering.',
  'Â© 2026 NAINA STORE. Fresh Choices, Every Day.'
WHERE NOT EXISTS (SELECT 1 FROM public.shop_settings);

-- 2. Default Delivery Settings
INSERT INTO public.delivery_settings (
  delivery_charge, free_delivery_threshold, min_order_amount,
  is_delivery_available, delivery_areas, estimated_delivery_text
)
SELECT
  30.00,
  500.00,
  100.00,
  TRUE,
  ARRAY['Green Park', 'Market Road', 'Indiranagar', 'Koramangala', 'Jayanagar'],
  'Same-day doorstep delivery within 60â€“90 minutes'
WHERE NOT EXISTS (SELECT 1 FROM public.delivery_settings);

-- 3. Default Homepage Sections
INSERT INTO public.homepage_sections (section_key, title, subtitle, section_type, content, display_order, is_enabled)
VALUES
  ('hero', 'Fresh Choices, Every Day.', 'Handpicked groceries, farm-fresh staples, and daily household essentials delivered to your doorstep with Cash on Delivery.', 'hero', '{"primaryButtonText":"Shop Now","primaryButtonLink":"/products","secondaryButtonText":"Browse Categories","secondaryButtonLink":"/categories"}'::jsonb, 1, TRUE),
  ('intro', 'Welcome to Your Neighborhood Pantry', 'Carefully curated staples, pure oils, fresh produce, and trusted everyday brands.', 'intro', '{"highlight":"Same-day neighborhood delivery â€¢ Pay Cash on Delivery"}'::jsonb, 2, TRUE),
  ('categories', 'Browse Categories', 'Explore 20 essential grocery aisles curated for your daily kitchen needs.', 'categories', '{"limit":10}'::jsonb, 3, TRUE),
  ('featured', 'Featured Products', 'Our freshest seasonal picks and pantry favorites.', 'featured', '{"limit":8}'::jsonb, 4, TRUE),
  ('bestsellers', 'Best Sellers', 'Most ordered daily essentials by local families.', 'bestsellers', '{"limit":8}'::jsonb, 5, TRUE),
  ('new_arrivals', 'New Arrivals', 'Recently stocked additions to our shelves.', 'new_arrivals', '{"limit":8}'::jsonb, 6, TRUE),
  ('offers', 'Special Offers', 'Seasonal savings and bundle deals active right now.', 'offers', '{}'::jsonb, 7, TRUE),
  ('why_choose', 'Why Choose Us?', 'Quality, freshness, and honest neighborhood service in every basket.', 'why_choose', '{"points":[{"title":"Farm-Fresh Quality","description":"Inspected daily for freshness, purity, and clean packaging."},{"title":"Transparent Billing","description":"Itemized bills with zero hidden fees and flexible Cash on Delivery."},{"title":"Fast Local Delivery","description":"Quick neighborhood dispatch or instant WhatsApp order support."},{"title":"Easy Ordering","description":"Order directly on the website or send your cart via WhatsApp in one tap."}]}'::jsonb, 8, TRUE),
  ('contact', 'Visit or Reach Out', 'Call us, message us on WhatsApp, or visit our store.', 'contact', '{}'::jsonb, 9, TRUE)
ON CONFLICT (section_key) DO NOTHING;

-- 4. Default Hero Banner
INSERT INTO public.banners (title, subtitle, button_text, button_link, placement, display_order, is_active)
SELECT
  'Fresh Choices, Every Day.',
  'Wholesome staples, garden-fresh produce, aromatic spices & daily essentials delivered straight to your home.',
  'Shop Now',
  '/products',
  'hero',
  1,
  TRUE
WHERE NOT EXISTS (SELECT 1 FROM public.banners WHERE placement = 'hero');

-- 5. Initial 20 Categories
INSERT INTO public.categories (name, slug, description, icon_name, display_order, is_active)
VALUES
  ('Fruits & Vegetables', 'fruits-and-vegetables', 'Fresh seasonal fruits, leafy greens, and daily vegetables.', 'Apple', 1, TRUE),
  ('Rice, Grains & Cereals', 'rice-grains-and-cereals', 'Ponni, Basmati, Sona Masoori, millets, wheat, and flours.', 'Wheat', 2, TRUE),
  ('Dals & Pulses', 'dals-and-pulses', 'Toor dal, moong dal, chana, rajma, and whole pulses.', 'Bean', 3, TRUE),
  ('Oil & Ghee', 'oil-and-ghee', 'Cold-pressed cooking oils, sunflower oil, and pure cow ghee.', 'Droplets', 4, TRUE),
  ('Masala & Spices', 'masala-and-spices', 'Whole spices, freshly ground powders, and blended masalas.', 'Flame', 5, TRUE),
  ('Snacks & Savouries', 'snacks-and-savouries', 'Traditional namkeens, biscuits, chips, and evening snacks.', 'Cookie', 6, TRUE),
  ('Bakery Products', 'bakery-products', 'Fresh breads, buns, rusks, and tea-time bakes.', 'Croissant', 7, TRUE),
  ('Beverages', 'beverages', 'Tea, coffee, health drinks, and refreshing juices.', 'Coffee', 8, TRUE),
  ('Dairy Products', 'dairy-products', 'Fresh milk, curd, paneer, butter, and cheese.', 'Milk', 9, TRUE),
  ('Breakfast & Instant Foods', 'breakfast-and-instant-foods', 'Oats, poha, vermicelli, noodles, and ready mixes.', 'Utensils', 10, TRUE),
  ('Sugar, Salt & Sweeteners', 'sugar-salt-and-sweeteners', 'Refined sugar, organic jaggery, rock salt, and honey.', 'Sparkles', 11, TRUE),
  ('Pickles & Ready-to-Eat', 'pickles-and-ready-to-eat', 'Homemade-style pickles, papads, chutneys, and sauces.', 'Jar', 12, TRUE),
  ('Personal Care', 'personal-care', 'Soaps, shampoos, oral care, and daily hygiene essentials.', 'HeartHandshake', 13, TRUE),
  ('Home Cleaning & Household', 'home-cleaning-and-household', 'Detergents, dishwash liquids, floor cleaners, and brushes.', 'SprayCan', 14, TRUE),
  ('Pooja & Spiritual Products', 'pooja-and-spiritual-products', 'Agarbatti, camphor, diya oil, wicks, and pooja samagri.', 'Sun', 15, TRUE),
  ('Baby Care', 'baby-care', 'Gentle baby diapers, wipes, lotions, and baby food.', 'Baby', 16, TRUE),
  ('Kitchen Essentials', 'kitchen-essentials', 'Foil, cling wrap, scrubbers, tissues, and storage bags.', 'ChefHat', 17, TRUE),
  ('Stationery & Daily Utilities', 'stationery-and-daily-utilities', 'Notebooks, pens, batteries, bulbs, and everyday utilities.', 'Pencil', 18, TRUE),
  ('Pet Care', 'pet-care', 'Nutritious pet food and daily pet care supplies.', 'PawPrint', 19, TRUE),
  ('Non-Vegetarian & Eggs', 'non-vegetarian-and-eggs', 'Farm-fresh eggs and protein essentials.', 'Egg', 20, TRUE)
ON CONFLICT (slug) DO NOTHING;

-- 6. Required Initial Seed Products (Only Dog Food in Pet Care, and Eggs in Non-Vegetarian & Eggs)
INSERT INTO public.products (
  category_id, name, slug, description, price, unit, stock_quantity, low_stock_threshold,
  is_available, is_featured, is_bestseller, is_new_arrival
)
SELECT
  c.id,
  'Dog Food',
  'dog-food',
  'Complete balanced nutrition kibble for adult dogs with essential vitamins and minerals.',
  280.00,
  'kg',
  25,
  5,
  TRUE,
  FALSE,
  FALSE,
  FALSE
FROM public.categories c
WHERE c.slug = 'pet-care'
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.products (
  category_id, name, slug, description, price, unit, stock_quantity, low_stock_threshold,
  is_available, is_featured, is_bestseller, is_new_arrival
)
SELECT
  c.id,
  'Eggs',
  'eggs',
  'Farm-fresh white & brown table eggs packed hygienically for daily nutrition.',
  84.00,
  'dozen',
  40,
  8,
  TRUE,
  TRUE,
  TRUE,
  FALSE
FROM public.categories c
WHERE c.slug = 'non-vegetarian-and-eggs'
ON CONFLICT (slug) DO NOTHING;

-- 9. Promote Admin User
INSERT INTO public.profiles (id, email, full_name, role, is_active)
SELECT id, email, 'Store Owner', 'admin', true
FROM auth.users
WHERE email = 'ranjithran2345@gmail.com'
ON CONFLICT (id) DO UPDATE SET role = 'admin', is_active = true;

