-- ============================================================================
-- NAINA STORE — Initial Seed Data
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
  'Monday – Sunday',
  'NAINA STORE — Fresh Choices, Every Day.',
  'Shop fresh groceries, grains, spices, oils, dairy, and daily essentials online from NAINA STORE with Cash on Delivery and WhatsApp ordering.',
  '© 2026 NAINA STORE. Fresh Choices, Every Day.'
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
  'Same-day doorstep delivery within 60–90 minutes'
WHERE NOT EXISTS (SELECT 1 FROM public.delivery_settings);

-- 3. Default Homepage Sections
INSERT INTO public.homepage_sections (section_key, title, subtitle, section_type, content, display_order, is_enabled)
VALUES
  ('hero', 'Fresh Choices, Every Day.', 'Handpicked groceries, farm-fresh staples, and daily household essentials delivered to your doorstep with Cash on Delivery.', 'hero', '{"primaryButtonText":"Shop Now","primaryButtonLink":"/products","secondaryButtonText":"Browse Categories","secondaryButtonLink":"/categories"}'::jsonb, 1, TRUE),
  ('intro', 'Welcome to Your Neighborhood Pantry', 'Carefully curated staples, pure oils, fresh produce, and trusted everyday brands.', 'intro', '{"highlight":"Same-day neighborhood delivery • Pay Cash on Delivery"}'::jsonb, 2, TRUE),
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
