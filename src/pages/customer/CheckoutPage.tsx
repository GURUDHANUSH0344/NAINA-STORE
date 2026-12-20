import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Banknote, CheckCircle2, Loader2, MessageCircle, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { CustomerLayout } from '../../components/layout/CustomerLayout';
import { useCartStore } from '../../store/cartStore';
import { useShopStore } from '../../store/shopStore';
import {
  calculateBill,
  generateWhatsAppOrderMessage,
  roundMoney,
} from '../../services/billingService';
import { orderService } from '../../services/orderService';
import { buildWhatsAppUrl, formatINR } from '../../utils/format';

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
  const navigate = useNavigate();
  const { items, selectedOfferId, clearCart, saveGuestOrderRef } = useCartStore();
  const { settings, deliverySettings, activeOffers } = useShopStore();

  const [submitting, setSubmitting] = useState(false);

  const selectedOffer = activeOffers.find((o) => o.id === selectedOfferId) || null;
  const bill = calculateBill(items, deliverySettings, selectedOffer);

  const {
    register,
    handleSubmit,
    getValues,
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
    if (!bill.meetsMinimumOrder) {
      toast.error(`Minimum order amount is ${formatINR(bill.minOrderAmount)}`);
      return;
    }

    setSubmitting(true);
    try {
      const result = await orderService.placeCodOrder({
        customerName: values.fullName,
        customerPhone: values.phone,
        customerEmail: '',
        deliveryAddress: values.address,
        areaLocality: values.area,
        landmark: values.landmark || '',
        deliveryInstructions: values.instructions || '',
        items: items.map((i) => ({ product_id: i.productId, quantity: i.quantity })),
        offerId: selectedOffer?.id || null,
      });

      saveGuestOrderRef({
        orderId: result.order_id,
        orderNumber: result.order_number,
        accessToken: result.access_token,
        createdAt: new Date().toISOString(),
      });

      clearCart();
      toast.success(`Order ${result.order_number} placed!`);
      navigate(
        `/order-success/${result.order_id}?token=${encodeURIComponent(result.access_token)}`
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to place order. Please check stock.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleWhatsAppCheckout = () => {
    const values = getValues();
    const msg = generateWhatsAppOrderMessage({
      shopName: settings.shop_name,
      items,
      bill,
      customer: {
        fullName: values.fullName,
        phone: values.phone,
        address: values.address,
        area: values.area,
        landmark: values.landmark,
        instructions: values.instructions,
      },
    });
    window.open(buildWhatsAppUrl(settings.whatsapp_number, msg), '_blank', 'noopener,noreferrer');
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
            Fast guest checkout — no account needed. Pay with Cash on Delivery.
          </p>
        </div>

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
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--color-primary)] py-3.5 text-sm font-bold text-white hover:opacity-95 transition disabled:opacity-50"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {submitting ? 'Placing Order...' : 'PLACE ORDER'}
              </button>

              <button
                type="button"
                onClick={handleWhatsAppCheckout}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[#234B36]/25 bg-[#F1E8D5]/50 py-2.5 text-xs font-bold text-[#234B36] hover:bg-[#DCE8D9]"
              >
                <MessageCircle className="h-4 w-4" />
                Send via WhatsApp Instead
              </button>

              <p className="flex items-center justify-center gap-1.5 text-[11px] text-[#26352B]/60 pt-1">
                <ShieldCheck className="h-3.5 w-3.5 text-[#234B36]" />
                Final prices & stock are verified securely on the server.
              </p>
            </div>
          </div>
        </form>
      </div>
    </CustomerLayout>
  );
};
