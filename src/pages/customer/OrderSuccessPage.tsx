import React, { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { CheckCircle2, ArrowRight, Eye } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CustomerLayout } from '../../components/layout/CustomerLayout';
import { OrderStatusBadge } from '../../components/common/StatusBadge';
import { orderService } from '../../services/orderService';
import { formatINR } from '../../utils/format';
import { getLocalizedProductName, getLocalizedUnit } from '../../utils/localize';
import type { Order, OrderItem } from '../../types';

export const OrderSuccessPage: React.FC = () => {
  const { t, i18n } = useTranslation(['customer', 'common']);
  const lang = i18n.language || 'en';
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');

  const [order, setOrder] = useState<Order | null>(null);
  const [items, setItems] = useState<OrderItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    orderService
      .getOrderDetails(id, token)
      .then((res) => {
        if (res) {
          setOrder(res.order);
          setItems(res.items);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id, token]);

  return (
    <CustomerLayout>
      <div className="mx-auto max-w-3xl px-4 py-10">
        {loading ? (
          <div className="rounded-3xl bg-white p-10 text-center text-sm text-[#26352B]/65">
            {t('customer:orders.loadingOrders')}
          </div>
        ) : !order ? (
          <div className="rounded-3xl bg-white p-10 text-center space-y-4">
            <h1 className="font-display text-2xl font-bold text-[#234B36]">
              {t('customer:orders.orderNotFound')}
            </h1>
            <Link to="/" className="text-sm font-semibold text-[#A47752] hover:underline">
              {t('customer:orders.backToMyOrders')}
            </Link>
          </div>
        ) : (
          <div className="rounded-3xl bg-white border border-[#234B36]/15 p-6 sm:p-8 shadow-sm space-y-6">
            <div className="text-center space-y-2">
              <div className="mx-auto h-14 w-14 rounded-full bg-[#DCE8D9] text-[#234B36] flex items-center justify-center">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#234B36]">
                {t('customer:orders.orderConfirmedTitle')}
              </h1>
              <p className="text-sm text-[#26352B]/75">
                {order.customer_name} ·{' '}
                <strong className="text-[#234B36]">{order.order_number}</strong>
              </p>
              <div className="pt-1">
                <OrderStatusBadge status={order.order_status} />
              </div>
            </div>

            <div className="rounded-2xl bg-[#F1E8D5]/40 p-5 space-y-3">
              <h2 className="font-display text-base font-semibold text-[#234B36]">
                {t('customer:orders.orderedItems')}
              </h2>
              <div className="divide-y divide-[#234B36]/10">
                {items.map((item) => (
                  <div key={item.id} className="py-2 flex justify-between gap-3 text-sm">
                    <span>
                      {getLocalizedProductName(
                        { name: item.product_name, name_ta: item.product_name_ta },
                        lang
                      )}{' '}
                      ({item.quantity} {getLocalizedUnit(item.unit, lang)} ×{' '}
                      {formatINR(item.unit_price)})
                    </span>
                    <span className="font-semibold shrink-0">{formatINR(item.line_total)}</span>
                  </div>
                ))}
              </div>
              <div className="pt-3 border-t border-[#234B36]/15 space-y-1 text-sm">
                <div className="flex justify-between">
                  <span>{t('customer:checkout.subtotal')}</span>
                  <span>{formatINR(order.subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span>{t('customer:checkout.deliveryCharge')}</span>
                  <span>
                    {order.delivery_charge === 0
                      ? t('customer:cart.free')
                      : formatINR(order.delivery_charge)}
                  </span>
                </div>
                {order.discount_amount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>{t('customer:checkout.discount')}</span>
                    <span>-{formatINR(order.discount_amount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-base font-bold text-[#234B36] pt-2">
                  <span>
                    {t('customer:checkout.grandTotal')} ({t('common:paymentMethod.codBadge')})
                  </span>
                  <span>{formatINR(order.grand_total)}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link
                to="/products"
                className="inline-flex items-center gap-2 rounded-xl border border-[#234B36]/25 px-5 py-2.5 text-sm font-semibold text-[#234B36] hover:bg-[#F1E8D5]"
              >
                {t('customer:orders.continueShopping')}
              </Link>
              <Link
                to={`/order/${order.id}${token ? `?token=${encodeURIComponent(token)}` : ''}`}
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-primary)] px-5 py-2.5 text-sm font-semibold text-white"
              >
                <Eye className="h-4 w-4" />
                {t('customer:orders.trackViewBill')}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        )}
      </div>
    </CustomerLayout>
  );
};
