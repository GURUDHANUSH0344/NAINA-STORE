import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Minus,
  Plus,
  ShoppingBag,
  ShoppingBasket,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import { CustomerLayout } from '../../components/layout/CustomerLayout';
import { useCartStore } from '../../store/cartStore';
import { useShopStore } from '../../store/shopStore';
import { calculateBill, roundMoney } from '../../services/billingService';
import { formatINR } from '../../utils/format';
import { getLocalizedProductName, getLocalizedUnit } from '../../utils/localize';
import type { Product } from '../../types';

export const CartPage: React.FC = () => {
  const { t, i18n } = useTranslation(['customer', 'common']);
  const lang = i18n.language || 'en';

  const {
    items,
    selectedOfferId,
    updateQuantity,
    removeItem,
    clearCart,
    setSelectedOfferId,
    syncCartItemMetadata,
  } = useCartStore();
  const { deliverySettings, activeOffers, fetchStoreConfig } = useShopStore();

  useEffect(() => {
    fetchStoreConfig();
  }, [fetchStoreConfig]);

  useEffect(() => {
    if (!isSupabaseConfigured || items.length === 0) return;
    const ids = items.map((i) => i.productId);
    supabase
      .from('products')
      .select('*, category:categories(*), images:product_images(*)')
      .in('id', ids)
      .then(({ data, error }) => {
        if (!error && data) {
          syncCartItemMetadata(
            (data as Product[]).map((p) => ({
              ...p,
              price: Number(p.price),
              stock_quantity: Number(p.stock_quantity),
              low_stock_threshold: Number(p.low_stock_threshold),
            }))
          );
        }
      });
    // Sync once on cart load when item IDs change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.length, syncCartItemMetadata]);

  const selectedOffer = activeOffers.find((o) => o.id === selectedOfferId) || null;
  const bill = calculateBill(items, deliverySettings, selectedOffer);

  const handleQty = (productId: string, qty: number) => {
    const res = updateQuantity(productId, qty);
    if (!res.ok && res.message) toast.error(res.message);
  };

  return (
    <CustomerLayout>
      <div className="mx-auto max-w-7xl px-3 sm:px-4 py-6 sm:py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display fluid-page-title font-bold text-[#234B36]">
              {t('customer:cart.title')}
            </h1>
            <p className="text-sm text-[#26352B]/70">
              {t('customer:cart.whatsappEnquiryNote')}
            </p>
          </div>
          {items.length > 0 && (
            <button
              type="button"
              onClick={() => {
                clearCart();
                toast.success(t('common:notifications.cartCleared'));
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {t('customer:cart.clearCart')}
            </button>
          )}
        </div>

        {items.length === 0 ? (
          <div className="rounded-3xl bg-white border border-[#234B36]/10 p-10 sm:p-12 text-center space-y-4">
            <ShoppingBag className="h-12 w-12 mx-auto text-[#A47752]/60" />
            <h2 className="font-display text-2xl font-semibold text-[#234B36]">
              {t('customer:cart.emptyTitle')}
            </h2>
            <p className="text-sm text-[#26352B]/70 max-w-md mx-auto">
              {t('customer:cart.emptySubtitle')}
            </p>
            <Link
              to="/products"
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-primary)] px-6 py-3 text-sm font-semibold text-white"
            >
              {t('customer:cart.browseGroceries')} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Cart Items */}
            <div className="lg:col-span-2 space-y-3">
              {items.map((item) => {
                const lineTotal = roundMoney(item.price * item.quantity);
                const displayName = getLocalizedProductName(
                  { name: item.name, name_ta: item.nameTa },
                  lang
                );
                const displayUnit = getLocalizedUnit(item.unit, lang);
                return (
                  <div
                    key={item.productId}
                    className="rounded-2xl bg-white border border-[#234B36]/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={displayName}
                          className="h-16 w-16 rounded-xl object-cover bg-[#F1E8D5] shrink-0"
                        />
                      ) : (
                        <div className="h-16 w-16 rounded-xl bg-[#DCE8D9] text-[#234B36] flex items-center justify-center shrink-0">
                          <ShoppingBasket className="h-6 w-6" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <Link
                          to={`/product/${item.slug}`}
                          className="font-display font-semibold text-[#26352B] hover:text-[#234B36] truncate block"
                        >
                          {displayName}
                        </Link>
                        <p className="text-xs text-[#A47752]">
                          {formatINR(item.price)} / {displayUnit}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-4">
                      <div className="inline-flex items-center rounded-xl border border-[#234B36]/20 bg-[#F1E8D5]/40">
                        <button
                          type="button"
                          onClick={() => handleQty(item.productId, item.quantity - 1)}
                          className="p-2 text-[#234B36] hover:bg-white rounded-l-xl"
                          aria-label={t('customer:cart.decreaseQty')}
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="px-3 text-xs font-bold text-[#234B36]">
                          {item.quantity} {displayUnit}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleQty(item.productId, item.quantity + 1)}
                          className="p-2 text-[#234B36] hover:bg-white rounded-r-xl"
                          aria-label={t('customer:cart.increaseQty')}
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="text-right min-w-20">
                        <p className="font-bold text-sm text-[#234B36]">{formatINR(lineTotal)}</p>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeItem(item.productId)}
                        className="rounded-lg p-1.5 text-red-500 hover:bg-red-50"
                        aria-label={t('customer:cart.removeItem', { name: displayName })}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Automatic Bill Summary */}
            <div className="space-y-4">
              <div className="rounded-3xl bg-white border border-[#234B36]/15 p-5 sm:p-6 shadow-xs space-y-4">
                <h2 className="font-display text-xl font-bold text-[#234B36]">
                  {t('customer:cart.billSummary')}
                </h2>

                {activeOffers.length > 0 && (
                  <div>
                    <label className="block text-xs font-medium text-[#26352B]/75 mb-1">
                      {t('customer:cart.applyOffer')}
                    </label>
                    <select
                      value={selectedOfferId || ''}
                      onChange={(e) => setSelectedOfferId(e.target.value || null)}
                      className="w-full rounded-xl border border-[#234B36]/20 px-3 py-2 text-xs bg-white"
                    >
                      <option value="">{t('customer:cart.noOffer')}</option>
                      {activeOffers.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.name} (
                          {o.discount_type === 'percentage'
                            ? `${o.discount_value}%`
                            : `${formatINR(o.discount_value)}`}
                          )
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {!deliverySettings.is_delivery_available && (
                  <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700">
                    {t('customer:cart.deliveryPausedWarning')}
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

                <div className="space-y-2 text-sm pt-2">
                  <div className="flex justify-between">
                    <span className="text-[#26352B]/75">{t('customer:cart.productsSubtotal')}</span>
                    <span className="font-medium">{formatINR(bill.subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#26352B]/75">{t('customer:cart.deliveryCharge')}</span>
                    <span className="font-medium">
                      {bill.deliveryCharge === 0
                        ? t('customer:cart.free')
                        : formatINR(bill.deliveryCharge)}
                    </span>
                  </div>
                  {bill.discountAmount > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <span>{t('customer:cart.discount')}</span>
                      <span>-{formatINR(bill.discountAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-lg font-bold text-[#234B36] pt-3 border-t border-gray-100">
                    <span>{t('customer:cart.grandTotal')}</span>
                    <span>{formatINR(bill.grandTotal)}</span>
                  </div>
                  <p className="text-[11px] text-[#A47752] font-medium">
                    {t('customer:cart.paymentCodOnly')}
                  </p>
                </div>

                <div className="space-y-2.5 pt-2">
                  <Link
                    to="/checkout"
                    className={`w-full inline-flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold text-white transition ${
                      bill.meetsMinimumOrder && deliverySettings.is_delivery_available
                        ? 'bg-[var(--color-primary)] hover:opacity-95'
                        : 'bg-gray-300 pointer-events-none'
                    }`}
                  >
                    {t('customer:cart.proceedToCheckout')}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </CustomerLayout>
  );
};
