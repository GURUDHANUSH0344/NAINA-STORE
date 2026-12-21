import React from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CustomerHeader } from './CustomerHeader';
import { CustomerFooter } from './CustomerFooter';
import { useCartStore } from '../../store/cartStore';
import { useShopStore } from '../../store/shopStore';
import { calculateBill } from '../../services/billingService';
import { formatINR } from '../../utils/format';

export const CustomerLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { t } = useTranslation('customer');
  const items = useCartStore((s) => s.items);
  const { deliverySettings, activeOffers } = useShopStore();
  const selectedOfferId = useCartStore((s) => s.selectedOfferId);
  const selectedOffer = activeOffers.find((o) => o.id === selectedOfferId) || null;
  const bill = calculateBill(items, deliverySettings, selectedOffer);

  return (
    <div className="min-h-screen w-full flex flex-col bg-[#F1E8D5]/25">
      <CustomerHeader />
      <main className="flex-1 w-full min-w-0">{children}</main>

      {/* Mobile Sticky Cart Bar */}
      {items.length > 0 && (
        <div className="md:hidden sticky bottom-0 z-30 px-3 pt-2 pb-safe bg-gradient-to-t from-[#F1E8D5]/95 via-[#F1E8D5]/80 to-transparent">
          <Link
            to="/cart"
            className="flex items-center justify-between gap-2 rounded-2xl bg-[var(--color-primary)] px-4 py-3 text-white shadow-lg"
          >
            <div className="flex items-center gap-2 min-w-0">
              <ShoppingBag className="h-5 w-5 text-[#F1E8D5] shrink-0" />
              <span className="text-xs sm:text-sm font-medium truncate">
                {t('cart.itemCount', { count: items.length })}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="font-bold text-sm">{formatINR(bill.grandTotal)}</span>
              <span className="rounded-lg bg-[#F1E8D5] px-2.5 py-1 text-xs font-semibold text-[#234B36]">
                {t('cart.viewCart')}
              </span>
            </div>
          </Link>
        </div>
      )}

      <CustomerFooter />
    </div>
  );
};
