import { describe, expect, it } from 'vitest';
import {
  getLocalizedCategoryName,
  getLocalizedProductName,
  getLocalizedUnit,
} from '../../utils/localize';
import { calculateBill, generateWhatsAppOrderMessage } from '../billingService';

describe('Bilingual English & Tamil Localization', () => {
  it('falls back to English when Tamil product/category translation is missing', () => {
    expect(getLocalizedProductName({ name: 'Ponni Rice', name_ta: '' }, 'ta')).toBe('Ponni Rice');
    expect(getLocalizedProductName({ name: 'Ponni Rice', name_ta: 'பொன்னி அரிசி' }, 'ta')).toBe(
      'பொன்னி அரிசி'
    );
    expect(getLocalizedProductName({ name: 'Ponni Rice', name_ta: 'பொன்னி அரிசி' }, 'en')).toBe(
      'Ponni Rice'
    );

    expect(
      getLocalizedCategoryName({ name: 'Fruits & Vegetables', slug: 'fruits-vegetables' }, 'ta')
    ).toBe('பழங்கள் & காய்கறிகள்');
    expect(getLocalizedUnit('kg', 'ta')).toBe('கிலோ');
    expect(getLocalizedUnit('kg', 'en')).toBe('kg');
  });

  it('generates WhatsApp order messages in Tamil and English while keeping ₹ currency', () => {
    const items = [
      {
        productId: 'p1',
        name: 'Ponni Rice',
        nameTa: 'பொன்னி அரிசி',
        slug: 'ponni-rice',
        categoryId: 'c1',
        categoryName: 'Rice',
        price: 70,
        unit: 'kg',
        quantity: 2,
        stockQuantity: 10,
        imageUrl: '',
      },
    ];
    const bill = calculateBill(items, {
      id: 'd1',
      delivery_charge: 30,
      free_delivery_threshold: 500,
      min_order_amount: 100,
      is_delivery_available: true,
      delivery_areas: [],
      estimated_delivery_text: '',
      updated_at: '',
    });

    const tamilMsg = generateWhatsAppOrderMessage({
      shopName: 'NAINA STORE',
      items,
      bill,
      language: 'ta',
    });
    expect(tamilMsg).toContain('வணக்கம் NAINA STORE!');
    expect(tamilMsg).toContain('பொன்னி அரிசி');
    expect(tamilMsg).toContain('₹140');
    expect(tamilMsg).toContain('₹170');

    const englishMsg = generateWhatsAppOrderMessage({
      shopName: 'NAINA STORE',
      items,
      bill,
      language: 'en',
    });
    expect(englishMsg).toContain('Hello NAINA STORE!');
    expect(englishMsg).toContain('Ponni Rice');
    expect(englishMsg).toContain('₹170');
  });
});
