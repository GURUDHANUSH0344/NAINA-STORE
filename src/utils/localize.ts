import type { Category, Product } from '../types';

const CATEGORY_TAMIL_FALLBACKS: Record<string, string> = {
  'fruits-vegetables': 'பழங்கள் & காய்கறிகள்',
  'fruits-and-vegetables': 'பழங்கள் & காய்கறிகள்',
  'rice-grains-cereals': 'அரிசி & தானியங்கள்',
  'rice-grains-and-cereals': 'அரிசி & தானியங்கள்',
  'dals-pulses': 'பருப்பு வகைகள்',
  'dals-and-pulses': 'பருப்பு வகைகள்',
  'oil-ghee': 'எண்ணெய் & நெய்',
  'oil-and-ghee': 'எண்ணெய் & நெய்',
  'masala-spices': 'மசாலா & நறுமணப் பொருட்கள்',
  'masala-and-spices': 'மசாலா & நறுமணப் பொருட்கள்',
  'snacks-savouries': 'தின்பண்டங்கள்',
  'snacks-and-savouries': 'தின்பண்டங்கள்',
  'bakery-products': 'பேக்கரி பொருட்கள்',
  beverages: 'பானங்கள்',
  'dairy-products': 'பால் பொருட்கள்',
  'breakfast-instant-foods': 'காலை & உடனடி உணவுகள்',
  'breakfast-and-instant-foods': 'காலை & உடனடி உணவுகள்',
  'sugar-salt-sweeteners': 'சர்க்கரை, உப்பு & இனிப்புகள்',
  'sugar-salt-and-sweeteners': 'சர்க்கரை, உப்பு & இனிப்புகள்',
  'pickles-ready-to-eat': 'ஊறுகாய் & தயார் உணவுகள்',
  'personal-care': 'தனிப்பட்ட பராமரிப்பு',
  'home-cleaning-household': 'வீட்டு சுத்தம் & பராமரிப்பு',
  'home-cleaning-and-household': 'வீட்டு சுத்தம் & பராமரிப்பு',
  'pooja-spiritual-products': 'பூஜை பொருட்கள்',
  'pooja-and-spiritual-products': 'பூஜை பொருட்கள்',
  'baby-care': 'குழந்தை பராமரிப்பு',
  'kitchen-essentials': 'சமையலறை பொருட்கள்',
  'stationery-daily-utilities': 'எழுதுபொருள் & தினசரி பொருட்கள்',
  'stationery-and-daily-utilities': 'எழுதுபொருள் & தினசரி பொருட்கள்',
  'pet-care': 'செல்லப்பிராணி பராமரிப்பு',
  'non-vegetarian-eggs': 'முட்டை & அசைவம்',
  'non-vegetarian-and-eggs': 'முட்டை & அசைவம்',
};

const UNIT_TAMIL_MAP: Record<string, string> = {
  kg: 'கிலோ',
  g: 'கிராம்',
  litre: 'லி.',
  l: 'லி.',
  ml: 'மி.லி.',
  packet: 'பாக்கெட்',
  piece: 'எண்ணிக்கை',
  bottle: 'பாட்டில்',
  box: 'பெட்டி',
  dozen: 'டஜன்',
};

export function getLocalizedField(
  englishText: string | undefined | null,
  tamilText: string | undefined | null,
  language: string
): string {
  const en = (englishText || '').trim();
  const ta = (tamilText || '').trim();
  if (language.startsWith('ta') && ta) {
    return ta;
  }
  return en;
}

export function getLocalizedCategoryName(
  category: Pick<Category, 'name' | 'name_ta' | 'slug'> | undefined | null,
  language: string,
  fallback = 'Grocery'
): string {
  if (!category) return fallback;
  if (language.startsWith('ta')) {
    if (category.name_ta?.trim()) return category.name_ta.trim();
    const mapped = CATEGORY_TAMIL_FALLBACKS[category.slug?.toLowerCase() || ''];
    if (mapped) return mapped;
  }
  return category.name || fallback;
}

export function getLocalizedProductName(
  product: Pick<Product, 'name' | 'name_ta'> | undefined | null,
  language: string
): string {
  if (!product) return '';
  return getLocalizedField(product.name, product.name_ta, language);
}

export function getLocalizedProductDescription(
  product: Pick<Product, 'description' | 'description_ta'> | undefined | null,
  language: string
): string {
  if (!product) return '';
  return getLocalizedField(product.description, product.description_ta, language);
}

export function getLocalizedUnit(unit: string, language: string): string {
  if (!language.startsWith('ta')) return unit;
  const key = unit.trim().toLowerCase();
  return UNIT_TAMIL_MAP[key] || unit;
}
