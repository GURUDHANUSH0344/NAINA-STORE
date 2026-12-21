import { describe, expect, it } from 'vitest';
import { calculateBill, generateWhatsAppOrderMessage } from '../billingService';
import type { CartItem, DeliverySettings, Offer } from '../../types';

const sampleItems: CartItem[] = [
  {
    productId: 'p1',
    name: 'Ponni Rice',
    slug: 'ponni-rice',
    categoryId: 'c1',
    categoryName: 'Rice',
    price: 70,
    unit: 'kg',
    quantity: 2,
    stockQuantity: 20,
    imageUrl: '',
  },
  {
    productId: 'p2',
    name: 'Sunflower Oil',
    slug: 'sunflower-oil',
    categoryId: 'c2',
    categoryName: 'Oil',
    price: 160,
    unit: 'litre',
    quantity: 1,
    stockQuantity: 10,
    imageUrl: '',
  },
  {
    productId: 'p3',
    name: 'Sugar',
    slug: 'sugar',
    categoryId: 'c3',
    categoryName: 'Sweeteners',
    price: 50,
    unit: 'kg',
    quantity: 1,
    stockQuantity: 15,
    imageUrl: '',
  },
];

const delivery: DeliverySettings = {
  id: 'd1',
  delivery_charge: 30,
  free_delivery_threshold: 500,
  min_order_amount: 100,
  is_delivery_available: true,
  delivery_areas: ['Green Park'],
  estimated_delivery_text: '60 mins',
  updated_at: '',
};

describe('billingService', () => {
  it('calculates subtotal, delivery charge, and grand total accurately', () => {
    const bill = calculateBill(sampleItems, delivery, null);
    expect(bill.subtotal).toBe(350);
    expect(bill.deliveryCharge).toBe(30);
    expect(bill.discountAmount).toBe(0);
    expect(bill.grandTotal).toBe(380);
    expect(bill.meetsMinimumOrder).toBe(true);
    expect(bill.amountForFreeDelivery).toBe(150);

    const updatedDelivery: DeliverySettings = { ...delivery, delivery_charge: 40 };
    const updatedBill = calculateBill(sampleItems, updatedDelivery, null);
    expect(updatedBill.subtotal).toBe(350);
    expect(updatedBill.deliveryCharge).toBe(40);
    expect(updatedBill.grandTotal).toBe(390);
  });

  it('waives delivery charge when free delivery threshold is reached', () => {
    const bigCart = [{ ...sampleItems[0], quantity: 8 }]; // 560
    const bill = calculateBill(bigCart, delivery, null);
    expect(bill.subtotal).toBe(560);
    expect(bill.deliveryCharge).toBe(0);
    expect(bill.isFreeDelivery).toBe(true);
    expect(bill.grandTotal).toBe(560);
  });

  it('applies active percentage offer and ignores expired offers', () => {
    const activeOffer: Offer = {
      id: 'o1',
      name: '10% Off',
      description: '',
      discount_type: 'percentage',
      discount_value: 10,
      applicable_product_ids: [],
      applicable_category_ids: [],
      min_order_amount: 200,
      start_date: new Date(Date.now() - 86400000).toISOString(),
      end_date: new Date(Date.now() + 86400000).toISOString(),
      banner_url: '',
      banner_path: '',
      is_active: true,
      created_at: '',
      updated_at: '',
    };

    const bill = calculateBill(sampleItems, delivery, activeOffer);
    expect(bill.discountAmount).toBe(35);
    expect(bill.grandTotal).toBe(345);

    const expiredOffer: Offer = {
      ...activeOffer,
      end_date: new Date(Date.now() - 1000).toISOString(),
    };
    const expiredBill = calculateBill(sampleItems, delivery, expiredOffer);
    expect(expiredBill.discountAmount).toBe(0);
  });

  it('generates formatted WhatsApp order message', () => {
    const bill = calculateBill(sampleItems, delivery, null);
    const msg = generateWhatsAppOrderMessage({
      shopName: 'NAINA STORE',
      items: sampleItems,
      bill,
      customer: {
        fullName: 'Ranjith',
        phone: '9876543210',
        address: '12 Market Road',
        landmark: 'Near Park',
      },
    });
    expect(msg).toContain('Hello NAINA STORE!');
    expect(msg).toContain('CUSTOMER DETAILS:');
    expect(msg).toContain('Name: Ranjith');
    expect(msg).toContain('Phone: 9876543210');
    expect(msg).toContain('Address: 12 Market Road');
    expect(msg).toContain('Landmark: Near Park');
    expect(msg).toContain('ORDER DETAILS:');
    expect(msg).toContain('1. Ponni Rice');
    expect(msg).toContain('   Quantity: 2 kg');
    expect(msg).toContain('   Price: ₹140');
    expect(msg).toContain('BILL SUMMARY:');
    expect(msg).toContain('Subtotal: ₹350');
    expect(msg).toContain('Delivery Charge: ₹30');
    expect(msg).toContain('Grand Total: ₹380');
    expect(msg).toContain('Payment Method: Cash on Delivery.');
  });
});
