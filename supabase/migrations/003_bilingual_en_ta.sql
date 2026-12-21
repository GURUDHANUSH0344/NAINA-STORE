-- ============================================================================
-- Migration 003: Complete Bilingual Support (English + Tamil)
-- Extends categories, products, and order_items while reusing existing columns.
-- ============================================================================

ALTER TABLE public.categories
  ADD COLUMN IF NOT EXISTS name_ta TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS description_ta TEXT NOT NULL DEFAULT '';

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS name_ta TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS description_ta TEXT NOT NULL DEFAULT '';

ALTER TABLE public.order_items
  ADD COLUMN IF NOT EXISTS product_name_ta TEXT NOT NULL DEFAULT '';

-- Seed accurate Tamil names & descriptions for standard initial categories (preserving custom edits)
UPDATE public.categories
SET
  name_ta = CASE slug
    WHEN 'fruits-vegetables' THEN 'பழங்கள் & காய்கறிகள்'
    WHEN 'fruits-and-vegetables' THEN 'பழங்கள் & காய்கறிகள்'
    WHEN 'rice-grains-cereals' THEN 'அரிசி & தானியங்கள்'
    WHEN 'rice-grains-and-cereals' THEN 'அரிசி & தானியங்கள்'
    WHEN 'dals-pulses' THEN 'பருப்பு வகைகள்'
    WHEN 'dals-and-pulses' THEN 'பருப்பு வகைகள்'
    WHEN 'oil-ghee' THEN 'எண்ணெய் & நெய்'
    WHEN 'oil-and-ghee' THEN 'எண்ணெய் & நெய்'
    WHEN 'masala-spices' THEN 'மசாலா & நறுமணப் பொருட்கள்'
    WHEN 'masala-and-spices' THEN 'மசாலா & நறுமணப் பொருட்கள்'
    WHEN 'snacks-savouries' THEN 'தின்பண்டங்கள்'
    WHEN 'snacks-and-savouries' THEN 'தின்பண்டங்கள்'
    WHEN 'bakery-products' THEN 'பேக்கரி பொருட்கள்'
    WHEN 'beverages' THEN 'பானங்கள்'
    WHEN 'dairy-products' THEN 'பால் பொருட்கள்'
    WHEN 'breakfast-instant-foods' THEN 'காலை & உடனடி உணவுகள்'
    WHEN 'breakfast-and-instant-foods' THEN 'காலை & உடனடி உணவுகள்'
    WHEN 'sugar-salt-sweeteners' THEN 'சர்க்கரை, உப்பு & இனிப்புகள்'
    WHEN 'sugar-salt-and-sweeteners' THEN 'சர்க்கரை, உப்பு & இனிப்புகள்'
    WHEN 'pickles-ready-to-eat' THEN 'ஊறுகாய் & தயார் உணவுகள்'
    WHEN 'personal-care' THEN 'தனிப்பட்ட பராமரிப்பு'
    WHEN 'home-cleaning-household' THEN 'வீட்டு சுத்தம் & பராமரிப்பு'
    WHEN 'home-cleaning-and-household' THEN 'வீட்டு சுத்தம் & பராமரிப்பு'
    WHEN 'pooja-spiritual-products' THEN 'பூஜை பொருட்கள்'
    WHEN 'pooja-and-spiritual-products' THEN 'பூஜை பொருட்கள்'
    WHEN 'baby-care' THEN 'குழந்தை பராமரிப்பு'
    WHEN 'kitchen-essentials' THEN 'சமையலறை அத்தியாவசியங்கள்'
    WHEN 'stationery-daily-utilities' THEN 'எழுதுபொருள் & தினசரி பொருட்கள்'
    WHEN 'stationery-and-daily-utilities' THEN 'எழுதுபொருள் & தினசரி பொருட்கள்'
    WHEN 'pet-care' THEN 'செல்லப்பிராணி பராமரிப்பு'
    WHEN 'non-vegetarian-eggs' THEN 'முட்டை & அசைவம்'
    WHEN 'non-vegetarian-and-eggs' THEN 'முட்டை & அசைவம்'
    ELSE name_ta
  END,
  description_ta = CASE slug
    WHEN 'fruits-vegetables' THEN 'புதிய பருவகால பழங்கள், கீரைகள் மற்றும் அன்றாட காய்கறிகள்.'
    WHEN 'fruits-and-vegetables' THEN 'புதிய பருவகால பழங்கள், கீரைகள் மற்றும் அன்றாட காய்கறிகள்.'
    WHEN 'rice-grains-cereals' THEN 'பொன்னி, பாஸ்மதி, சோனா மசூரி அரிசி, சிறுதானியங்கள் மற்றும் மாவு வகைகள்.'
    WHEN 'rice-grains-and-cereals' THEN 'பொன்னி, பாஸ்மதி, சோனா மசூரி அரிசி, சிறுதானியங்கள் மற்றும் மாவு வகைகள்.'
    WHEN 'dals-pulses' THEN 'துவரம் பருப்பு, பாசிப்பருப்பு, கடலைப்பருப்பு மற்றும் முழு தானியங்கள்.'
    WHEN 'dals-and-pulses' THEN 'துவரம் பருப்பு, பாசிப்பருப்பு, கடலைப்பருப்பு மற்றும் முழு தானியங்கள்.'
    WHEN 'oil-ghee' THEN 'சுத்தமான சமையல் எண்ணெய், சூரியகாந்தி எண்ணெய் மற்றும் பசு நெய்.'
    WHEN 'oil-and-ghee' THEN 'சுத்தமான சமையல் எண்ணெய், சூரியகாந்தி எண்ணெய் மற்றும் பசு நெய்.'
    WHEN 'masala-spices' THEN 'முழு மசாலா பொருட்கள், அரைத்த பொடிகள் மற்றும் சமையல் மசாலாக்கள்.'
    WHEN 'masala-and-spices' THEN 'முழு மசாலா பொருட்கள், அரைத்த பொடிகள் மற்றும் சமையல் மசாலாக்கள்.'
    WHEN 'non-vegetarian-eggs' THEN 'பண்ணை புதிய முட்டைகள் மற்றும் அசைவ அத்தியாவசியங்கள்.'
    WHEN 'non-vegetarian-and-eggs' THEN 'பண்ணை புதிய முட்டைகள் மற்றும் அசைவ அத்தியாவசியங்கள்.'
    ELSE description_ta
  END
WHERE COALESCE(name_ta, '') = '' OR COALESCE(description_ta, '') = '';

-- Seed Tamil names for common starter grocery items where Tamil is not yet set
UPDATE public.products
SET
  name_ta = CASE lower(trim(name))
    WHEN 'eggs' THEN 'முட்டைகள்'
    WHEN 'carrot' THEN 'கேரட்'
    WHEN 'radish' THEN 'முள்ளங்கி'
    WHEN 'rice' THEN 'அரிசி'
    WHEN 'ponni rice' THEN 'பொன்னி அரிசி'
    WHEN 'sunflower oil' THEN 'சூரியகாந்தி எண்ணெய்'
    WHEN 'sugar' THEN 'சர்க்கரை'
    ELSE name_ta
  END,
  description_ta = CASE lower(trim(name))
    WHEN 'eggs' THEN 'அன்றாட ஊட்டச்சத்திற்காக சுத்தமாக பேக் செய்யப்பட்ட புதிய பண்ணை முட்டைகள்.'
    ELSE description_ta
  END
WHERE COALESCE(name_ta, '') = '';

CREATE INDEX IF NOT EXISTS idx_products_name_ta ON public.products(name_ta);
CREATE INDEX IF NOT EXISTS idx_categories_name_ta ON public.categories(name_ta);
