import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertTriangle, Banknote, CheckCircle2, Loader2, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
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
import { getLocalizedField, getLocalizedProductName, getLocalizedUnit } from '../../utils/localize';
import type { DeliverySettings, Offer, Product, ShopSettings } from '../../types';

interface CheckoutValues {
  fullName: string;
  phone: string;
  address: string;
  area: string;
  landmark?: string;
  instructions?: string;
}

export const CheckoutPage: React.FC = () => {
  const { t, i18n } = useTranslation(['customer', 'common']);
  const lang = i18n.language || 'en';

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

  const checkoutSchema = useMemo(
    () =>
      z.object({
        fullName: z.string().min(2, t('customer:checkout.validation.fullName')),
        phone: z.string().min(10, t('customer:checkout.validation.phone')),
        address: z.string().min(5, t('customer:checkout.validation.address')),
        area: z.string().min(2, t('customer:checkout.validation.area')),
        landmark: z.string().optional(),
        instructions: z.string().optional(),
      }),
    [t]
  );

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
      toast.error(t('customer:checkout.cartEmptyToast'));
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
            const localizedName = getLocalizedField(
              fresh?.name || item.name,
              fresh?.name_ta || item.nameTa,
              lang
            );
            if (!fresh) {
              warnings.push(`${localizedName} (${t('common:actions.unavailable')})`);
              return item;
            }
            if (!fresh.is_available || fresh.stock_quantity <= 0) {
              warnings.push(`${localizedName} — ${t('common:status.outOfStock')}`);
            } else if (item.quantity > fresh.stock_quantity) {
              const localizedUnit = getLocalizedUnit(fresh.unit, lang);
              warnings.push(
                `${localizedName}: ${t('customer:productDetail.availableInStock', {
                  qty: fresh.stock_quantity,
                  unit: localizedUnit,
                })}`
              );
            }
            return {
              ...item,
              name: fresh.name,
              nameTa: fresh.name_ta,
              price: fresh.price,
              unit: fresh.unit,
              stockQuantity: fresh.stock_quantity,
            };
          });

          if (warnings.length > 0) {
            setStockWarnings(warnings);
            toast.error(t('customer:checkout.fixCartToast'));
            return;
          }
        }
      }

      if (!latestDelivery.is_delivery_available) {
        toast.error(t('customer:checkout.deliveryPausedToast'));
        return;
      }

      const freshBill = calculateBill(latestItems, latestDelivery, latestOffer);
      if (!freshBill.meetsMinimumOrder) {
        toast.error(
          t('customer:checkout.minOrderToast', { amount: formatINR(freshBill.minOrderAmount) })
        );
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
        language: lang,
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
      toast.success(t('customer:checkout.whatsappOpenedToast'));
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
          <h1 className="font-display text-2xl font-bold text-[#234B36]">
            {t('customer:checkout.emptyTitle')}
          </h1>
          <p className="text-sm text-[#26352B]/70">{t('customer:checkout.emptySubtitle')}</p>
          <Link
            to="/products"
            className="inline-block rounded-xl bg-[#234B36] px-6 py-3 text-sm font-semibold text-white"
          >
            {t('customer:checkout.browseProducts')}
          </Link>
        </div>
      </CustomerLayout>
    );
  }

  return (
    <CustomerLayout>
      <div className="mx-auto max-w-7xl px-3 sm:px-4 py-6 sm:py-8 space-y-6">
        <div>
          <h1 className="font-display fluid-page-title font-bold text-[#234B36]">
            {t('customer:checkout.title')}
          </h1>
          <p className="text-sm text-[#26352B]/70">
            {t('customer:checkout.deliveryDetailsSubtitle')}
          </p>
        </div>

        {stockWarnings.length > 0 && (
          <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 space-y-2">
            <div className="flex items-center gap-2 font-semibold">
              <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0" />
              <span>{t('customer:checkout.stockWarningTitle')}</span>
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
              {t('customer:checkout.editCart')}
            </Link>
          </div>
        )}

        {whatsappOpened && (
          <div className="rounded-2xl border border-[#234B36]/25 bg-[#DCE8D9]/70 p-4 text-sm text-[#234B36] space-y-1">
            <p className="font-semibold">{t('customer:checkout.whatsappOpenedToast')}</p>
            <p className="text-xs text-[#26352B]/80">
              {t('customer:checkout.orderSubmittedNotice')}
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <section className="rounded-3xl bg-white border border-[#234B36]/10 p-5 sm:p-6 shadow-xs space-y-4">
              <h2 className="font-display text-lg font-semibold text-[#234B36]">
                {t('customer:checkout.deliveryDetailsTitle')}
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">
                    {t('customer:checkout.fullName')}
                  </label>
                  <input
                    type="text"
                    {...register('fullName')}
                    placeholder={t('customer:checkout.fullNamePlaceholder')}
                    className="w-full rounded-xl border border-[#234B36]/20 px-3.5 py-2.5 text-sm"
                  />
                  {errors.fullName && (
                    <p className="text-xs text-red-600 mt-1">{errors.fullName.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1">
                    {t('customer:checkout.mobileNumber')}
                  </label>
                  <input
                    type="tel"
                    {...register('phone')}
                    placeholder={t('customer:checkout.mobilePlaceholder')}
                    className="w-full rounded-xl border border-[#234B36]/20 px-3.5 py-2.5 text-sm"
                  />
                  {errors.phone && (
                    <p className="text-xs text-red-600 mt-1">{errors.phone.message}</p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium mb-1">
                    {t('customer:checkout.completeAddress')}
                  </label>
                  <textarea
                    rows={2}
                    {...register('address')}
                    placeholder={t('customer:checkout.addressPlaceholder')}
                    className="w-full rounded-xl border border-[#234B36]/20 px-3.5 py-2.5 text-sm"
                  />
                  {errors.address && (
                    <p className="text-xs text-red-600 mt-1">{errors.address.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1">
                    {t('customer:checkout.areaLocality')}
                  </label>
                  <input
                    type="text"
                    list="delivery-areas-list"
                    placeholder={t('customer:checkout.areaPlaceholder')}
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
                  <label className="block text-xs font-medium mb-1">
                    {t('customer:checkout.landmark')}
                  </label>
                  <input
                    type="text"
                    {...register('landmark')}
                    placeholder={t('customer:checkout.landmarkPlaceholder')}
                    className="w-full rounded-xl border border-[#234B36]/20 px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium mb-1">
                    {t('customer:checkout.instructions')}
                  </label>
                  <input
                    type="text"
                    {...register('instructions')}
                    placeholder={t('customer:checkout.instructionsPlaceholder')}
                    className="w-full rounded-xl border border-[#234B36]/20 px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>
            </section>

            <section className="rounded-3xl bg-white border border-[#234B36]/10 p-5 sm:p-6 shadow-xs space-y-3">
              <h2 className="font-display text-lg font-semibold text-[#234B36]">
                {t('customer:checkout.paymentMethod')}
              </h2>
              <div className="rounded-2xl border-2 border-[#234B36] bg-[#DCE8D9]/40 p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Banknote className="h-6 w-6 text-[#234B36] shrink-0" />
                  <div>
                    <p className="font-bold text-sm text-[#234B36]">
                      {t('customer:checkout.codOnlyTitle')}
                    </p>
                    <p className="text-xs text-[#26352B]/70">
                      {t('customer:checkout.codOnlyDesc')}
                    </p>
                  </div>
                </div>
                <CheckCircle2 className="h-5 w-5 text-[#234B36] shrink-0" />
              </div>
            </section>
          </div>

          {/* Order Summary */}
          <div className="space-y-4">
            <div className="rounded-3xl bg-white border border-[#234B36]/15 p-5 sm:p-6 shadow-xs space-y-4">
              <h2 className="font-display text-xl font-bold text-[#234B36]">
                {t('customer:checkout.orderBill')}
              </h2>

              {!deliverySettings.is_delivery_available && (
                <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700">
                  {t('customer:checkout.deliveryPausedBanner')}
                </div>
              )}

              {bill.amountForFreeDelivery > 0 && (
                <div className="rounded-xl bg-[#DCE8D9]/70 px-3.5 py-2.5 text-xs text-[#234B36]">
                  {t('customer:cart.freeDeliveryHint', {
                    amount: formatINR(bill.amountForFreeDelivery),
                  })}
                </div>
              )}

              {!bill.meetsMinimumOrder && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-800">
                  {t('customer:cart.minOrderHint', { amount: formatINR(bill.minOrderAmount) })}
                </div>
              )}

              <div className="divide-y divide-gray-100 max-h-60 overflow-y-auto">
                {items.map((item) => {
                  const displayName = getLocalizedProductName(
                    { name: item.name, name_ta: item.nameTa },
                    lang
                  );
                  const displayUnit = getLocalizedUnit(item.unit, lang);
                  return (
                    <div key={item.productId} className="py-2 flex justify-between gap-3 text-xs">
                      <span>
                        {displayName} × {item.quantity} {displayUnit}
                      </span>
                      <span className="font-semibold shrink-0">
                        {formatINR(roundMoney(item.price * item.quantity))}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-2 text-sm pt-2 border-t border-gray-100">
                <div className="flex justify-between">
                  <span className="text-[#26352B]/75">{t('customer:checkout.subtotal')}</span>
                  <span>{formatINR(bill.subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#26352B]/75">{t('customer:checkout.deliveryCharge')}</span>
                  <span>
                    {bill.deliveryCharge === 0
                      ? t('customer:cart.free')
                      : formatINR(bill.deliveryCharge)}
                  </span>
                </div>
                {bill.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>{t('customer:checkout.discount')}</span>
                    <span>-{formatINR(bill.discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-lg font-bold text-[#234B36] pt-2 border-t border-gray-100">
                  <span>{t('customer:checkout.grandTotal')}</span>
                  <span>{formatINR(bill.grandTotal)}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || !bill.meetsMinimumOrder || !deliverySettings.is_delivery_available}
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--color-primary)] py-3.5 text-sm font-bold text-white hover:opacity-95 transition disabled:opacity-50"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {submitting ? t('customer:checkout.openingWhatsapp') : t('customer:checkout.placeOrder')}
              </button>

              <p className="flex items-center justify-center gap-1.5 text-[11px] text-[#26352B]/60 pt-1 text-center">
                <ShieldCheck className="h-3.5 w-3.5 text-[#234B36] shrink-0" />
                {t('customer:checkout.verifyDisclaimer')}
              </p>
            </div>
          </div>
        </form>
      </div>
    </CustomerLayout>
  );
};
