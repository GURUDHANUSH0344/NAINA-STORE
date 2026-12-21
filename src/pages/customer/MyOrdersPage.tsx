import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CustomerLayout } from '../../components/layout/CustomerLayout';
import { OrderStatusBadge } from '../../components/common/StatusBadge';
import { useCartStore } from '../../store/cartStore';
import { orderService } from '../../services/orderService';
import { formatDateTime, formatINR } from '../../utils/format';
import type { Order } from '../../types';

export const MyOrdersPage: React.FC = () => {
  const { t } = useTranslation(['customer', 'common']);
  const guestOrders = useCartStore((s) => s.guestOrders);

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const [lookupId, setLookupId] = useState('');
  const [lookupToken, setLookupToken] = useState('');

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        if (guestOrders.length > 0) {
          const resolved = await Promise.all(
            guestOrders.map((ref) =>
              orderService
                .getOrderDetails(ref.orderId, ref.accessToken)
                .then((res): Order | null => (res ? { ...res.order, items: res.items } : null))
                .catch(() => null)
            )
          );
          setOrders(resolved.filter((o): o is Order => o !== null));
        } else {
          setOrders([]);
        }
      } catch {
        // Handled smoothly
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [guestOrders]);

  return (
    <CustomerLayout>
      <div className="mx-auto max-w-6xl px-3 sm:px-4 py-6 sm:py-8 space-y-6 sm:space-y-8">
        <div>
          <h1 className="font-display fluid-page-title font-bold text-[#234B36]">
            {t('customer:orders.myOrdersTitle')}
          </h1>
          <p className="text-sm text-[#26352B]/70 mt-1">
            {t('customer:orders.myOrdersSubtitle')}
          </p>
        </div>

        {/* Orders List */}
        <section className="space-y-4">
          <h2 className="font-display text-xl font-semibold text-[#234B36]">
            {t('customer:orders.recentOrders')}
          </h2>
          {loading ? (
            <div className="rounded-2xl bg-white p-8 text-center text-sm text-[#26352B]/60">
              {t('customer:orders.loadingOrders')}
            </div>
          ) : orders.length === 0 ? (
            <div className="rounded-2xl bg-white border border-[#234B36]/10 p-10 text-center space-y-3">
              <ClipboardList className="h-10 w-10 mx-auto text-[#A47752]/50" />
              <p className="text-sm text-[#26352B]/70">{t('customer:orders.noOrdersYet')}</p>
              <Link
                to="/products"
                className="inline-block rounded-xl bg-[#234B36] px-5 py-2.5 text-xs font-semibold text-white"
              >
                {t('customer:orders.shopGroceries')}
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {orders.map((order) => {
                const guestRef = guestOrders.find((g) => g.orderId === order.id);
                const detailHref = guestRef
                  ? `/order/${order.id}?token=${encodeURIComponent(guestRef.accessToken)}`
                  : `/order/${order.id}`;
                return (
                  <div
                    key={order.id}
                    className="rounded-2xl bg-white border border-[#234B36]/10 p-5 flex flex-wrap items-center justify-between gap-4 shadow-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2.5">
                        <span className="font-display font-bold text-[#234B36]">
                          {order.order_number}
                        </span>
                        <OrderStatusBadge status={order.order_status} />
                      </div>
                      <p className="text-xs text-[#26352B]/65 mt-1">
                        {formatDateTime(order.created_at)} ·{' '}
                        {t('customer:orders.itemCount', { count: order.items?.length || 0 })} ·{' '}
                        {t('common:paymentMethod.codBadge')}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="font-bold text-base text-[#234B36]">
                        {formatINR(order.grand_total)}
                      </span>
                      <Link
                        to={detailHref}
                        className="rounded-xl border border-[#234B36]/25 px-4 py-2 text-xs font-semibold text-[#234B36] hover:bg-[#F1E8D5]"
                      >
                        {t('customer:orders.trackViewBill')}
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Guest Order Token Lookup */}
        <section className="rounded-2xl bg-[#F1E8D5]/50 border border-[#A47752]/20 p-6 space-y-3">
          <h3 className="font-display text-base font-semibold text-[#234B36]">
            {t('customer:orders.lookupTitle')}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              value={lookupId}
              onChange={(e) => setLookupId(e.target.value)}
              placeholder={t('customer:orders.orderUuidPlaceholder')}
              className="rounded-xl border border-[#234B36]/20 bg-white px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={lookupToken}
              onChange={(e) => setLookupToken(e.target.value)}
              placeholder={t('customer:orders.accessTokenPlaceholder')}
              className="rounded-xl border border-[#234B36]/20 bg-white px-3 py-2 text-xs"
            />
            <Link
              to={
                lookupId && lookupToken
                  ? `/order/${lookupId.trim()}?token=${encodeURIComponent(lookupToken.trim())}`
                  : '#'
              }
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#234B36] px-4 py-2 text-xs font-semibold text-white"
            >
              <Search className="h-3.5 w-3.5" />
              {t('customer:orders.viewOrder')}
            </Link>
          </div>
        </section>
      </div>
    </CustomerLayout>
  );
};
