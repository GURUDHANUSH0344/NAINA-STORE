-- ============================================================================
-- Migration 003: Bilingual Support (English + Tamil) for Categories & Products
-- Adds optional Tamil name and description fields with English fallback.
-- ============================================================================

ALTER TABLE public.categories
  ADD COLUMN IF NOT EXISTS name_ta TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS description_ta TEXT NOT NULL DEFAULT '';

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS name_ta TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS description_ta TEXT NOT NULL DEFAULT '';

-- Seed Tamil names for standard initial grocery categories where blank
UPDATE public.categories
SET name_ta = CASE slug
  WHEN 'fruits-vegetables' THEN 'பழங்கள் & காய்கறிகள்'
  WHEN 'rice-grains-cereals' THEN 'அரிசி & தானியங்கள்'
  WHEN 'dals-pulses' THEN 'பருப்பு வகைகள்'
  WHEN 'oil-ghee' THEN 'எண்ணெய் & நெய்'
  WHEN 'masala-spices' THEN 'மசாலா & நறுமணப் பொருட்கள்'
  WHEN 'snacks-savouries' THEN 'தின்பண்டங்கள்'
  WHEN 'bakery-products' THEN 'பேக்கரி பொருட்கள்'
  WHEN 'beverages' THEN 'பானங்கள்'
  WHEN 'dairy-products' THEN 'பால் பொருட்கள்'
  WHEN 'breakfast-instant-foods' THEN 'காலை உணவு & உடனடி உணவுகள்'
  WHEN 'sugar-salt-sweeteners' THEN 'சர்க்கரை, உப்பு & இனிப்பூட்டிகள்'
  WHEN 'pickles-ready-to-eat' THEN 'ஊறுகாய் & தயார் உணவுகள்'
  WHEN 'personal-care' THEN 'தனிப்பட்ட பராமரிப்பு'
  WHEN 'home-cleaning-household' THEN 'வீட்டு சுத்தம் & பராமரிப்பு'
  WHEN 'pooja-spiritual-products' THEN 'பூஜை பொருட்கள்'
  WHEN 'baby-care' THEN 'குழந்தை பராமரிப்பு'
  WHEN 'kitchen-essentials' THEN 'சமையலறை அத்தியாவசியங்கள்'
  WHEN 'stationery-daily-utilities' THEN 'எழுதுபொருள் & தினசரி பயன்பாடு'
  WHEN 'pet-care' THEN 'செல்லப்பிராணி பராமரிப்பு'
  WHEN 'non-vegetarian-eggs' THEN 'முட்டை & அசைவம்'
  ELSE name_ta
END
WHERE COALESCE(name_ta, '') = '';
