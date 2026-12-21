import type { Category, Product } from '../types';

const CATEGORY_TAMIL_FALLBACKS: Record<string, { name: string; description: string }> = {
  'fruits-vegetables': {
    name: 'பழங்கள் & காய்கறிகள்',
    description: 'புதிய பருவகால பழங்கள், கீரைகள் மற்றும் அன்றாட காய்கறிகள்.',
  },
  'fruits-and-vegetables': {
    name: 'பழங்கள் & காய்கறிகள்',
    description: 'புதிய பருவகால பழங்கள், கீரைகள் மற்றும் அன்றாட காய்கறிகள்.',
  },
  'rice-grains-cereals': {
    name: 'அரிசி & தானியங்கள்',
    description: 'பொன்னி, பாஸ்மதி, சோனா மசூரி அரிசி, சிறுதானியங்கள் மற்றும் மாவு வகைகள்.',
  },
  'rice-grains-and-cereals': {
    name: 'அரிசி & தானியங்கள்',
    description: 'பொன்னி, பாஸ்மதி, சோனா மசூரி அரிசி, சிறுதானியங்கள் மற்றும் மாவு வகைகள்.',
  },
  'dals-pulses': {
    name: 'பருப்பு வகைகள்',
    description: 'துவரம் பருப்பு, பாசிப்பருப்பு, கடலைப்பருப்பு மற்றும் முழு தானியங்கள்.',
  },
  'dals-and-pulses': {
    name: 'பருப்பு வகைகள்',
    description: 'துவரம் பருப்பு, பாசிப்பருப்பு, கடலைப்பருப்பு மற்றும் முழு தானியங்கள்.',
  },
  'oil-ghee': {
    name: 'எண்ணெய் & நெய்',
    description: 'சுத்தமான சமையல் எண்ணெய், சூரியகாந்தி எண்ணெய் மற்றும் பசு நெய்.',
  },
  'oil-and-ghee': {
    name: 'எண்ணெய் & நெய்',
    description: 'சுத்தமான சமையல் எண்ணெய், சூரியகாந்தி எண்ணெய் மற்றும் பசு நெய்.',
  },
  'masala-spices': {
    name: 'மசாலா & நறுமணப் பொருட்கள்',
    description: 'முழு மசாலா பொருட்கள் மற்றும் அரைத்த மசாலா பொடிகள்.',
  },
  'masala-and-spices': {
    name: 'மசாலா & நறுமணப் பொருட்கள்',
    description: 'முழு மசாலா பொருட்கள் மற்றும் அரைத்த மசாலா பொடிகள்.',
  },
  'snacks-savouries': { name: 'தின்பண்டங்கள்', description: '' },
  'snacks-and-savouries': { name: 'தின்பண்டங்கள்', description: '' },
  'bakery-products': { name: 'பேக்கரி பொருட்கள்', description: '' },
  beverages: { name: 'பானங்கள்', description: '' },
  'dairy-products': { name: 'பால் பொருட்கள்', description: '' },
  'breakfast-instant-foods': { name: 'காலை & உடனடி உணவுகள்', description: '' },
  'breakfast-and-instant-foods': { name: 'காலை & உடனடி உணவுகள்', description: '' },
  'sugar-salt-sweeteners': { name: 'சர்க்கரை, உப்பு & இனிப்புகள்', description: '' },
  'sugar-salt-and-sweeteners': { name: 'சர்க்கரை, உப்பு & இனிப்புகள்', description: '' },
  'pickles-ready-to-eat': { name: 'ஊறுகாய் & தயார் உணவுகள்', description: '' },
  'personal-care': { name: 'தனிப்பட்ட பராமரிப்பு', description: '' },
  'home-cleaning-household': { name: 'வீட்டு சுத்தம் & பராமரிப்பு', description: '' },
  'home-cleaning-and-household': { name: 'வீட்டு சுத்தம் & பராமரிப்பு', description: '' },
  'pooja-spiritual-products': { name: 'பூஜை பொருட்கள்', description: '' },
  'pooja-and-spiritual-products': { name: 'பூஜை பொருட்கள்', description: '' },
  'baby-care': { name: 'குழந்தை பராமரிப்பு', description: '' },
  'kitchen-essentials': { name: 'சமையலறை பொருட்கள்', description: '' },
  'stationery-daily-utilities': { name: 'எழுதுபொருள் & தினசரி பொருட்கள்', description: '' },
  'stationery-and-daily-utilities': { name: 'எழுதுபொருள் & தினசரி பொருட்கள்', description: '' },
  'pet-care': { name: 'செல்லப்பிராணி பராமரிப்பு', description: '' },
  'non-vegetarian-eggs': {
    name: 'முட்டை & அசைவம்',
    description: 'பண்ணை புதிய முட்டைகள் மற்றும் அசைவ அத்தியாவசியங்கள்.',
  },
  'non-vegetarian-and-eggs': {
    name: 'முட்டை & அசைவம்',
    description: 'பண்ணை புதிய முட்டைகள் மற்றும் அசைவ அத்தியாவசியங்கள்.',
  },
};

// Exact non-brand everyday grocery names for clean display when DB name_ta is not yet filled
const COMMON_PRODUCT_TAMIL_GLOSSARY: Record<string, string> = {
  eggs: 'முட்டைகள்',
  egg: 'முட்டை',
  carrot: 'கேரட்',
  carrots: 'கேரட்',
  radish: 'முள்ளங்கி',
  rice: 'அரிசி',
  'ponni rice': 'பொன்னி அரிசி',
  'basmati rice': 'பாஸ்மதி அரிசி',
  'sunflower oil': 'சூரியகாந்தி எண்ணெய்',
  sugar: 'சர்க்கரை',
  salt: 'உப்பு',
  tomato: 'தக்காளி',
  tomatoes: 'தக்காளி',
  onion: 'வெங்காயம்',
  'red onion': 'சிவப்பு வெங்காயம்',
  potato: 'உருளைக்கிழங்கு',
  potatoes: 'உருளைக்கிழங்கு',
  milk: 'பால்',
  curd: 'தயிர்',
  ghee: 'நெய்',
  'turmeric powder': 'மஞ்சள் தூள்',
  'dog food': 'நாய் உணவு',
};

// Cross-language search aliases so searching Tamil or English finds the same products
const SEARCH_SYNONYMS: Array<[string, string[]]> = [
  ['அரிசி', ['rice', 'ponni', 'basmati', 'sona', 'grains']],
  ['rice', ['அரிசி', 'தானியங்கள்']],
  ['முட்டை', ['egg', 'eggs']],
  ['egg', ['முட்டை', 'முட்டைகள்']],
  ['எண்ணெய்', ['oil', 'sunflower', 'groundnut', 'coconut oil', 'ghee']],
  ['oil', ['எண்ணெய்']],
  ['நெய்', ['ghee']],
  ['காய்கறி', ['vegetable', 'vegetables', 'carrot', 'radish', 'tomato', 'onion']],
  ['vegetable', ['காய்கறி', 'காய்கறிகள்']],
  ['கேரட்', ['carrot']],
  ['முள்ளங்கி', ['radish']],
  ['தக்காளி', ['tomato', 'tomatoes']],
  ['வெங்காயம்', ['onion']],
  ['பருப்பு', ['dal', 'pulses', 'toor', 'moong']],
  ['சர்க்கரை', ['sugar']],
  ['பால்', ['milk', 'dairy']],
  ['மசாலா', ['masala', 'spices', 'turmeric']],
];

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
    if (mapped?.name) return mapped.name;
  }
  return category.name || fallback;
}

export function getLocalizedCategoryDescription(
  category: Pick<Category, 'description' | 'description_ta' | 'slug'> | undefined | null,
  language: string
): string {
  if (!category) return '';
  if (language.startsWith('ta')) {
    if (category.description_ta?.trim()) return category.description_ta.trim();
    const mapped = CATEGORY_TAMIL_FALLBACKS[category.slug?.toLowerCase() || ''];
    if (mapped?.description) return mapped.description;
  }
  return category.description || '';
}

export function getLocalizedProductName(
  product: Pick<Product, 'name' | 'name_ta'> | undefined | null,
  language: string
): string {
  if (!product) return '';
  if (language.startsWith('ta')) {
    if (product.name_ta?.trim()) return product.name_ta.trim();
    const glossaryMatch = COMMON_PRODUCT_TAMIL_GLOSSARY[product.name.trim().toLowerCase()];
    if (glossaryMatch) return glossaryMatch;
  }
  return product.name || '';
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

export function expandBilingualSearchTerms(query: string): string[] {
  const clean = query.trim().toLowerCase();
  if (!clean) return [];
  const terms = new Set<string>([clean]);

  for (const [key, equivalents] of SEARCH_SYNONYMS) {
    if (clean.includes(key) || key.includes(clean)) {
      terms.add(key);
      for (const eq of equivalents) terms.add(eq);
    }
  }
  return Array.from(terms);
}

export function matchesBilingualSearch(product: Product, query: string): boolean {
  const terms = expandBilingualSearchTerms(query);
  if (terms.length === 0) return true;

  const haystack = [
    product.name,
    product.name_ta || '',
    COMMON_PRODUCT_TAMIL_GLOSSARY[product.name.trim().toLowerCase()] || '',
    product.description,
    product.description_ta || '',
    product.category?.name || '',
    product.category?.name_ta || '',
    product.category ? getLocalizedCategoryName(product.category, 'ta', '') : '',
  ]
    .join(' ')
    .toLowerCase();

  return terms.some((term) => haystack.includes(term));
}
