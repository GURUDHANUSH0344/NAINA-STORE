import type { BillSummary, CartItem, DeliverySettings, Offer } from '../types';
import { formatINR } from '../utils/format';

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function isOfferCurrentlyValid(offer: Offer | null | undefined, now = new Date()): boolean {
  if (!offer || !offer.is_active) return false;
  const start = new Date(offer.start_date);
  const end = new Date(offer.end_date);
  return now >= start && now <= end;
}

export function calculateDiscountAmount(
  items: CartItem[],
  subtotal: number,
  offer: Offer | null | undefined
): number {
  if (!offer || !isOfferCurrentlyValid(offer)) return 0;
  if (subtotal < offer.min_order_amount) return 0;

  let eligibleSubtotal = subtotal;
  const hasProductScope = offer.applicable_product_ids && offer.applicable_product_ids.length > 0;
  const hasCategoryScope = offer.applicable_category_ids && offer.applicable_category_ids.length > 0;

  if (hasProductScope || hasCategoryScope) {
    eligibleSubtotal = items.reduce((sum, item) => {
      const matchesProduct = offer.applicable_product_ids?.includes(item.productId);
      const matchesCategory = offer.applicable_category_ids?.includes(item.categoryId);
      if (matchesProduct || matchesCategory) {
        return sum + roundMoney(item.price * item.quantity);
      }
      return sum;
    }, 0);
  }

  if (eligibleSubtotal <= 0) return 0;

  if (offer.discount_type === 'percentage') {
    const pct = Math.min(Math.max(offer.discount_value, 0), 100);
    return roundMoney((eligibleSubtotal * pct) / 100);
  }

  return roundMoney(Math.min(offer.discount_value, eligibleSubtotal));
}

export function calculateBill(
  items: CartItem[],
  deliverySettings: DeliverySettings | null,
  activeOffer?: Offer | null
): BillSummary {
  const subtotal = roundMoney(
    items.reduce((sum, item) => sum + roundMoney(item.price * item.quantity), 0)
  );

  const configuredCharge = deliverySettings ? Number(deliverySettings.delivery_charge) : 0;
  const freeThreshold = deliverySettings ? Number(deliverySettings.free_delivery_threshold) : 0;
  const minOrderAmount = deliverySettings ? Number(deliverySettings.min_order_amount) : 0;

  const isFreeDelivery =
    subtotal === 0 || (freeThreshold > 0 && subtotal >= freeThreshold) || configuredCharge === 0;
  const deliveryCharge = subtotal === 0 ? 0 : isFreeDelivery ? 0 : configuredCharge;
  const amountForFreeDelivery =
    freeThreshold > 0 && subtotal < freeThreshold ? roundMoney(freeThreshold - subtotal) : 0;

  const discountAmount = calculateDiscountAmount(items, subtotal, activeOffer);
  const grandTotal = Math.max(0, roundMoney(subtotal + deliveryCharge - discountAmount));
  const meetsMinimumOrder = subtotal >= minOrderAmount;

  return {
    subtotal,
    deliveryCharge,
    discountAmount,
    grandTotal,
    isFreeDelivery,
    amountForFreeDelivery,
    meetsMinimumOrder,
    minOrderAmount,
  };
}

export interface WhatsAppCustomerDetails {
  fullName?: string;
  phone?: string;
  address?: string;
  area?: string;
  landmark?: string;
  instructions?: string;
}

export function generateWhatsAppOrderMessage(params: {
  shopName: string;
  items: CartItem[];
  bill: BillSummary;
  customer?: WhatsAppCustomerDetails;
}): string {
  const { shopName, items, bill, customer } = params;
  const lines: string[] = [`Hello ${shopName}!`, '', 'I would like to place an order.'];

  if (customer && (customer.fullName || customer.phone || customer.address)) {
    lines.push('');
    lines.push('CUSTOMER DETAILS:');
    if (customer.fullName) lines.push(`Name: ${customer.fullName}`);
    if (customer.phone) lines.push(`Phone: ${customer.phone}`);
    if (customer.address) {
      const areaPart = customer.area ? `, ${customer.area}` : '';
      lines.push(`Address: ${customer.address}${areaPart}`);
    }
    if (customer.landmark) lines.push(`Landmark: ${customer.landmark}`);
    if (customer.instructions) lines.push(`Instructions: ${customer.instructions}`);
  }

  lines.push('');
  lines.push('ORDER DETAILS:');
  lines.push('');

  items.forEach((item, idx) => {
    const lineTotal = roundMoney(item.price * item.quantity);
    lines.push(`${idx + 1}. ${item.name}`);
    lines.push(`   Quantity: ${item.quantity} ${item.unit}`);
    lines.push(`   Price: ${formatINR(lineTotal)}`);
  });

  lines.push('');
  lines.push('BILL SUMMARY:');
  lines.push('');
  lines.push(`Subtotal: ${formatINR(bill.subtotal)}`);
  lines.push(
    `Delivery Charge: ${bill.deliveryCharge === 0 ? 'FREE' : formatINR(bill.deliveryCharge)}`
  );
  if (bill.discountAmount > 0) {
    lines.push(`Discount: -${formatINR(bill.discountAmount)}`);
  }
  lines.push(`Grand Total: ${formatINR(bill.grandTotal)}`);
  lines.push('');
  lines.push('Payment Method: Cash on Delivery.');
  lines.push('');
  lines.push('Please confirm my order.');
  return lines.join('\n');
}
