import React from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag } from 'lucide-react';
import { CustomerHeader } from './CustomerHeader';
import { CustomerFooter } from './CustomerFooter';
import { useCartStore } from '../../store/cartStore';
import { useShopStore } from '../../store/shopStore';
import { calculateBill } from '../../services/billingService';
import { formatINR } from '../../utils/format';

export const CustomerLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const items = useCartStore((s) => s.items);
  const { deliverySettings, activeOffers } = useShopStore();
  const selectedOfferId = useCartStore((s) => s.selectedOfferId);
  const selectedOffer = activeOffers.find((o) => o.id === selectedOfferId) || null;
  const bill = calculateBill(items, deliverySettings, selectedOffer);

  return (
    <div className="min-h-screen flex flex-col bg-[#F1E8D5]/25">
      <CustomerHeader />
      <main className="flex-1">{children}</main>

      {/* Mobile Sticky Cart Bar */}
      {items.length > 0 && (
        <div className="md:hidden sticky bottom-3 z-30 mx-4 mb-2">
          <Link
            to="/cart"
            className="flex items-center justify-between rounded-2xl bg-[var(--color-primary)] px-4 py-3 text-white shadow-lg"
          >
            <div className="flex items-center gap-2.5">
              <ShoppingBag className="h-5 w-5 text-[#F1E8D5]" />
              <span className="text-sm font-medium">
                {items.length} {items.length === 1 ? 'item' : 'items'} in cart
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-sm">{formatINR(bill.grandTotal)}</span>
              <span className="rounded-lg bg-[#F1E8D5] px-2.5 py-1 text-xs font-semibold text-[#234B36]">
                View Cart
              </span>
            </div>
          </Link>
        </div>
      )}

      <CustomerFooter />
    </div>
  );
};
