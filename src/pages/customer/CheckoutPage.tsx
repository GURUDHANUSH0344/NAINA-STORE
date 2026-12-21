import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertTriangle, Banknote, CheckCircle2, Loader2, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { CustomerLayout } from '../../components/layout/CustomerLayout';
import { useCartStore } from '../../store/cartStore';
import { useShopStore } from '../../store/shopStore';
import {
  calculateBill,
  generateWhatsAppOrderMessage,
  roundMoney,
} from '../../services/billingService';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import { buildWhatsAppUrl, formatINR } from '../../utils/format';
import type { DeliverySettings, Offer, Product, ShopSettings } from '../../types';

const checkoutSchema = z.object({
  fullName: z.string().min(2, 'Please enter your full name'),
  phone: z.string().min(10, 'Please enter a valid 10-digit mobile number'),
  address: z.string().min(5, 'Please enter your complete delivery address'),
  area: z.string().min(2, 'Please enter or select your area / locality'),
  landmark: z.string().optional(),
  instructions: z.string().optional(),
});

type CheckoutValues = z.infer<typeof checkoutSchema>;

export const CheckoutPage: React.FC = () => {
  const { items, selectedOfferId, syncCartItemMetadata } = useCartStore();
  const {
    settings,
    deliverySettings,
    activeOffers,
    fetchStoreConfig,
    setSettings,
    setDeliverySettings,
  } = useShopStore();

  useEffect(() => {
    fetchStoreConfig();
  }, [fetchStoreConfig]);

  const [submitting, setSubmitting] = useState(false);
  const [stockWarnings, setStockWarnings] = useState<string[]>([]);
  const [whatsappOpened, setWhatsappOpened] = useState(false);

  const selectedOffer = activeOffers.find((o) => o.id === selectedOfferId) || null;
  const bill = calculateBill(items, deliverySettings, selectedOffer);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CheckoutValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      fullName: '',
      phone: '',
      address: '',
      area: deliverySettings.delivery_areas?.[0] || '',
      landmark: '',
      instructions: '',
    },
  });

  const onSubmit = async (values: CheckoutValues) => {
    if (items.length === 0) {
      toast.error('Your cart is empty');
      return;
    }

    setSubmitting(true);
    setStockWarnings([]);
    setWhatsappOpened(false);

    try {
      let latestItems = [...items];
      let latestShop: ShopSettings = settings;
      let latestDelivery: DeliverySettings = deliverySettings;
      let latestOffer: Offer | null = selectedOffer;

      if (isSupabaseConfigured) {
        const productIds = items.map((i) => i.productId);
        const [prodRes, settingsRes, deliveryRes, offersRes] = await Promise.all([
          supabase
            .from('products')
            .select('*, category:categories(*), images:product_images(*)')
            .in('id', productIds),
          supabase.from('shop_settings').select('*').eq('is_active', true).limit(1).maybeSingle(),
          supabase.from('delivery_settings').select('*').limit(1).maybeSingle(),
          selectedOfferId
            ? supabase.from('offers').select('*').eq('id', selectedOfferId).maybeSingle()
            : Promise.resolve({ data: null, error: null }),
        ]);

        if (settingsRes.data) {
          latestShop = settingsRes.data as ShopSettings;
          setSettings(latestShop);
        }
        if (deliveryRes.data) {
          latestDelivery = deliveryRes.data as DeliverySettings;
          setDeliverySettings(latestDelivery);
        }
        if (offersRes.data) {
          latestOffer = offersRes.data as Offer;
        }

        if (!prodRes.error && prodRes.data) {
          const freshProducts = (prodRes.data as Product[]).map((p) => ({
            ...p,
            price: Number(p.price),
            stock_quantity: Number(p.stock_quantity),
            low_stock_threshold: Number(p.low_stock_threshold),
          }));

          syncCartItemMetadata(freshProducts);

          const byId = new Map(freshProducts.map((p) => [p.id, p]));
          const warnings: string[] = [];

          latestItems = items.map((item) => {
            const fresh = byId.get(item.productId);
            if (!fresh) {
              warnings.push(`"${item.name}" is no longer available in the store catalog.`);
              return item;
            }
            if (!fresh.is_available || fresh.stock_quantity <= 0) {
              warnings.push(`"${fresh.name}" is currently out of stock.`);
            } else if (item.quantity > fresh.stock_quantity) {
              warnings.push(
                `Only ${fresh.stock_quantity} ${fresh.unit} available for "${fresh.name}" (you requested ${item.quantity} ${fresh.unit}).`
              );
            }
            return {
              ...item,
              name: fresh.name,
              price: fresh.price,
              unit: fresh.unit,
              stockQuantity: fresh.stock_quantity,
            };
          });

          if (warnings.length > 0) {
            setStockWarnings(warnings);
            toast.error('Please update your cart quantities before ordering.');
            return;
          }
        }
      }

      if (!latestDelivery.is_delivery_available) {
        toast.error('Delivery is currently paused by the store.');
        return;
      }

      const freshBill = calculateBill(latestItems, latestDelivery, latestOffer);
      if (!freshBill.meetsMinimumOrder) {
        toast.error(`Minimum order amount is ${formatINR(freshBill.minOrderAmount)}`);
        return;
      }

      if (!latestShop.whatsapp_number?.trim()) {
        toast.error('Store WhatsApp number is not configured in Shop Settings.');
        return;
      }

      const message = generateWhatsAppOrderMessage({
        shopName: latestShop.shop_name,
        items: latestItems,
        bill: freshBill,
        customer: {
          fullName: values.fullName.trim(),
          phone: values.phone.trim(),
          address: values.address.trim(),
          area: values.area.trim(),
          landmark: values.landmark?.trim(),
          instructions: values.instructions?.trim(),
        },
      });

      const whatsappUrl = buildWhatsAppUrl(latestShop.whatsapp_number, message);
      window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
      setWhatsappOpened(true);
      toast.success('WhatsApp opened! Please press Send in WhatsApp to complete your order.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to prepare WhatsApp order.');
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <CustomerLayout>
        <div className="mx-auto max-w-2xl px-4 py-16 text-center space-y-4">
          <h1 className="font-display text-2xl font-bold text-[#234B36]">Your cart is empty</h1>
          <Link
            to="/products"
            className="inline-block rounded-xl bg-[#234B36] px-6 py-3 text-sm font-semibold text-white"
          >
            Browse Products
          </Link>
        </div>
      </CustomerLayout>
    );
  }

  return (
    <CustomerLayout>
      <div className="mx-auto max-w-7xl px-4 py-8 space-y-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#234B36]">Checkout</h1>
          <p className="text-sm text-[#26352B]/70">
            Enter your delivery details and click PLACE ORDER to send your order via WhatsApp.
          </p>
        </div>

        {stockWarnings.length > 0 && (
          <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 space-y-2">
            <div className="flex items-center gap-2 font-semibold">
              <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0" />
              <span>Please adjust your cart before placing the order:</span>
            </div>
            <ul className="list-disc pl-6 text-xs space-y-1">
              {stockWarnings.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
            <Link
              to="/cart"
              className="inline-block rounded-xl bg-[#234B36] px-4 py-2 text-xs font-semibold text-white"
            >
              Update Cart Quantities
            </Link>
          </div>
        )}

        {whatsappOpened && (
          <div className="rounded-2xl border border-[#234B36]/25 bg-[#DCE8D9]/70 p-4 text-sm text-[#234B36] space-y-1">
            <p className="font-semibold">
              WhatsApp opened with your order details!
            </p>
            <p className="text-xs text-[#26352B]/80">
              Please press <strong>Send</strong> in WhatsApp. Your order will be confirmed by{' '}
              {settings.shop_name} once received. Your cart has been preserved in case you need to
              make changes.
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <section className="rounded-3xl bg-white border border-[#234B36]/10 p-6 shadow-xs space-y-4">
              <h2 className="font-display text-lg font-semibold text-[#234B36]">
                Delivery Details
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">Full Name *</label>
                  <input
                    type="text"
                    {...register('fullName')}
                    placeholder="Enter your full name"
                    className="w-full rounded-xl border border-[#234B36]/20 px-3.5 py-2.5 text-sm"
                  />
                  {errors.fullName && (
                    <p className="text-xs text-red-600 mt-1">{errors.fullName.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1">Mobile Number *</label>
                  <input
                    type="tel"
                    {...register('phone')}
                    placeholder="9876543210"
                    className="w-full rounded-xl border border-[#234B36]/20 px-3.5 py-2.5 text-sm"
                  />
                  {errors.phone && (
                    <p className="text-xs text-red-600 mt-1">{errors.phone.message}</p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium mb-1">Delivery Address *</label>
                  <textarea
                    rows={2}
                    {...register('address')}
                    placeholder="House / Flat No., Building, Street Name"
                    className="w-full rounded-xl border border-[#234B36]/20 px-3.5 py-2.5 text-sm"
                  />
                  {errors.address && (
                    <p className="text-xs text-red-600 mt-1">{errors.address.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1">Area / Locality *</label>
                  <input
                    type="text"
                    list="delivery-areas-list"
                    {...register('area')}
                    className="w-full rounded-xl border border-[#234B36]/20 px-3.5 py-2.5 text-sm"
                  />
                  <datalist id="delivery-areas-list">
                    {deliverySettings.delivery_areas.map((a) => (
                      <option key={a} value={a} />
                    ))}
                  </datalist>
                  {errors.area && (
                    <p className="text-xs text-red-600 mt-1">{errors.area.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1">Landmark</label>
                  <input
                    type="text"
                    {...register('landmark')}
                    placeholder="Near temple, park, etc."
                    className="w-full rounded-xl border border-[#234B36]/20 px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium mb-1">
                    Delivery Instructions (optional)
                  </label>
                  <input
                    type="text"
                    {...register('instructions')}
                    placeholder="Call upon arrival, leave at gate, etc."
                    className="w-full rounded-xl border border-[#234B36]/20 px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>
            </section>

            <section className="rounded-3xl bg-white border border-[#234B36]/10 p-6 shadow-xs space-y-3">
              <h2 className="font-display text-lg font-semibold text-[#234B36]">Payment Method</h2>
              <div className="rounded-2xl border-2 border-[#234B36] bg-[#DCE8D9]/40 p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Banknote className="h-6 w-6 text-[#234B36]" />
                  <div>
                    <p className="font-bold text-sm text-[#234B36]">Cash on Delivery (COD)</p>
                    <p className="text-xs text-[#26352B]/70">
                      Pay in cash when your groceries are delivered to your doorstep.
                    </p>
                  </div>
                </div>
                <CheckCircle2 className="h-5 w-5 text-[#234B36]" />
              </div>
            </section>
          </div>

          {/* Order Summary */}
          <div className="space-y-4">
            <div className="rounded-3xl bg-white border border-[#234B36]/15 p-6 shadow-xs space-y-4">
              <h2 className="font-display text-xl font-bold text-[#234B36]">Order Bill</h2>

              {!deliverySettings.is_delivery_available && (
                <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700">
                  Delivery is currently paused by the store.
                </div>
              )}

              {bill.amountForFreeDelivery > 0 && (
                <div className="rounded-xl bg-[#DCE8D9]/70 px-3.5 py-2.5 text-xs text-[#234B36]">
                  Add <strong>{formatINR(bill.amountForFreeDelivery)}</strong> more to get FREE
                  delivery!
                </div>
              )}

              {!bill.meetsMinimumOrder && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-800">
                  Minimum order amount is <strong>{formatINR(bill.minOrderAmount)}</strong>.
                </div>
              )}

              <div className="divide-y divide-gray-100 max-h-60 overflow-y-auto">
                {items.map((item) => (
                  <div key={item.productId} className="py-2 flex justify-between gap-3 text-xs">
                    <span>
                      {item.name} × {item.quantity} {item.unit}
                    </span>
                    <span className="font-semibold">
                      {formatINR(roundMoney(item.price * item.quantity))}
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-2 text-sm pt-2 border-t border-gray-100">
                <div className="flex justify-between">
                  <span className="text-[#26352B]/75">Subtotal</span>
                  <span>{formatINR(bill.subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#26352B]/75">Delivery Charge</span>
                  <span>
                    {bill.deliveryCharge === 0 ? 'FREE' : formatINR(bill.deliveryCharge)}
                  </span>
                </div>
                {bill.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount</span>
                    <span>-{formatINR(bill.discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-lg font-bold text-[#234B36] pt-2 border-t border-gray-100">
                  <span>Grand Total</span>
                  <span>{formatINR(bill.grandTotal)}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || !bill.meetsMinimumOrder || !deliverySettings.is_delivery_available}
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--color-primary)] py-3.5 text-sm font-bold text-white hover:opacity-95 transition disabled:opacity-50"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {submitting ? 'Preparing Order...' : 'PLACE ORDER'}
              </button>

              <p className="flex items-center justify-center gap-1.5 text-[11px] text-[#26352B]/60 pt-1 text-center">
                <ShieldCheck className="h-3.5 w-3.5 text-[#234B36] shrink-0" />
                Final prices and stock are verified before order confirmation.
              </p>
            </div>
          </div>
        </form>
      </div>
    </CustomerLayout>
  );
};
