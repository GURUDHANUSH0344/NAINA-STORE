import type { BillSummary, CartItem, DeliverySettings, Offer } from '../types';
import { formatINR } from '../utils/format';
import { getLocalizedProductName, getLocalizedUnit } from '../utils/localize';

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
  language?: string;
}): string {
  const { shopName, items, bill, customer, language = 'en' } = params;
  const isTamil = language.startsWith('ta');

  const lines: string[] = isTamil
    ? [`வணக்கம் ${shopName}!`, '', 'நான் கீழ்க்கண்ட பொருட்களை ஆர்டர் செய்ய விரும்புகிறேன்.']
    : [`Hello ${shopName}!`, '', 'I would like to place an order.'];

  if (customer && (customer.fullName || customer.phone || customer.address)) {
    lines.push('');
    lines.push(isTamil ? 'வாடிக்கையாளர் விவரங்கள்:' : 'CUSTOMER DETAILS:');
    if (customer.fullName) lines.push(`${isTamil ? 'பெயர்' : 'Name'}: ${customer.fullName}`);
    if (customer.phone) lines.push(`${isTamil ? 'தொலைபேசி' : 'Phone'}: ${customer.phone}`);
    if (customer.address) {
      const areaPart = customer.area ? `, ${customer.area}` : '';
      lines.push(`${isTamil ? 'முகவரி' : 'Address'}: ${customer.address}${areaPart}`);
    }
    if (customer.landmark) lines.push(`${isTamil ? 'அடையாளம்' : 'Landmark'}: ${customer.landmark}`);
    if (customer.instructions)
      lines.push(`${isTamil ? 'குறிப்புகள்' : 'Instructions'}: ${customer.instructions}`);
  }

  lines.push('');
  lines.push(isTamil ? 'ஆர்டர் விவரங்கள்:' : 'ORDER DETAILS:');
  lines.push('');

  items.forEach((item, idx) => {
    const lineTotal = roundMoney(item.price * item.quantity);
    const displayName = getLocalizedProductName(
      { name: item.name, name_ta: item.nameTa },
      language
    );
    const displayUnit = getLocalizedUnit(item.unit, language);
    lines.push(`${idx + 1}. ${displayName}`);
    lines.push(`   ${isTamil ? 'அளவு' : 'Quantity'}: ${item.quantity} ${displayUnit}`);
    lines.push(`   ${isTamil ? 'விலை' : 'Price'}: ${formatINR(lineTotal)}`);
  });

  lines.push('');
  lines.push(isTamil ? 'பில் சுருக்கம்:' : 'BILL SUMMARY:');
  lines.push('');
  lines.push(`${isTamil ? 'கூட்டுத்தொகை' : 'Subtotal'}: ${formatINR(bill.subtotal)}`);
  lines.push(
    `${isTamil ? 'டெலிவரி கட்டணம்' : 'Delivery Charge'}: ${
      bill.deliveryCharge === 0 ? (isTamil ? 'இலவசம்' : 'FREE') : formatINR(bill.deliveryCharge)
    }`
  );
  if (bill.discountAmount > 0) {
    lines.push(`${isTamil ? 'தள்ளுபடி' : 'Discount'}: -${formatINR(bill.discountAmount)}`);
  }
  lines.push(`${isTamil ? 'மொத்த தொகை' : 'Grand Total'}: ${formatINR(bill.grandTotal)}`);
  lines.push('');
  lines.push(
    isTamil
      ? 'பணம் செலுத்தும் முறை: நேரடி பணம் செலுத்தல் (Cash on Delivery).'
      : 'Payment Method: Cash on Delivery.'
  );
  lines.push('');
  lines.push(isTamil ? 'தயவுசெய்து என் ஆர்டரை உறுதிப்படுத்தவும்.' : 'Please confirm my order.');
  return lines.join('\n');
}
