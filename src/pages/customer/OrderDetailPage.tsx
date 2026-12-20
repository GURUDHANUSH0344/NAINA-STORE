import React, { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, MapPin, Phone } from 'lucide-react';
import { CustomerLayout } from '../../components/layout/CustomerLayout';
import { OrderStatusBadge, PaymentStatusBadge } from '../../components/common/StatusBadge';
import { orderService } from '../../services/orderService';
import { formatDateTime, formatINR } from '../../utils/format';
import type { Order, OrderItem, OrderStatusHistory } from '../../types';

export const OrderDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');

  const [order, setOrder] = useState<Order | null>(null);
  const [items, setItems] = useState<OrderItem[]>([]);
  const [history, setHistory] = useState<OrderStatusHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    orderService
      .getOrderDetails(id, token)
      .then((res) => {
        if (!res) {
          setError('Order not found.');
        } else {
          setOrder(res.order);
          setItems(res.items);
          setHistory(res.history);
        }
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Unable to view this order.');
      })
      .finally(() => setLoading(false));
  }, [id, token]);

  return (
    <CustomerLayout>
      <div className="mx-auto max-w-4xl px-4 py-8 space-y-6">
        <Link
          to="/my-orders"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#234B36] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to My Orders
        </Link>

        {loading ? (
          <div className="rounded-3xl bg-white p-10 text-center text-sm text-[#26352B]/65">
            Loading order details...
          </div>
        ) : error || !order ? (
          <div className="rounded-3xl bg-white p-10 text-center space-y-2 border border-red-100">
            <h2 className="font-display text-xl font-bold text-[#26352B]">
              {error || 'Order not accessible'}
            </h2>
            <p className="text-xs text-[#26352B]/65">
              Guest orders require their secure order access token link.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="rounded-3xl bg-white border border-[#234B36]/10 p-6 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="font-display text-2xl font-bold text-[#234B36]">
                    {order.order_number}
                  </h1>
                  <p className="text-xs text-[#26352B]/65">
                    Placed on {formatDateTime(order.created_at)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <OrderStatusBadge status={order.order_status} />
                  <PaymentStatusBadge status={order.payment_status} />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-gray-100 text-sm">
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase text-[#A47752]">Delivery Address</p>
                  <p className="font-semibold">{order.customer_name}</p>
                  <p className="flex items-start gap-1.5 text-xs text-[#26352B]/80">
                    <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#A47752]" />
                    <span>
                      {order.delivery_address}
                      {order.area_locality ? `, ${order.area_locality}` : ''}
                    </span>
                  </p>
                  <p className="flex items-center gap-1.5 text-xs text-[#26352B]/80">
                    <Phone className="h-3.5 w-3.5 text-[#A47752]" />
                    {order.customer_phone}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase text-[#A47752]">Payment Method</p>
                  <p className="font-semibold">Cash on Delivery (COD)</p>
                  {order.delivery_instructions && (
                    <p className="text-xs text-[#26352B]/75">
                      Instructions: {order.delivery_instructions}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="rounded-3xl bg-white border border-[#234B36]/10 p-6 shadow-xs space-y-4">
              <h2 className="font-display text-lg font-semibold text-[#234B36]">Bill Summary</h2>
              <div className="divide-y divide-gray-100">
                {items.map((item) => (
                  <div key={item.id} className="py-2.5 flex justify-between text-sm">
                    <span>
                      {item.product_name} ({item.quantity} {item.unit} ×{' '}
                      {formatINR(item.unit_price)})
                    </span>
                    <span className="font-semibold">{formatINR(item.line_total)}</span>
                  </div>
                ))}
              </div>
              <div className="pt-3 border-t border-gray-200 space-y-1 text-sm">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>{formatINR(order.subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Delivery Charge</span>
                  <span>
                    {order.delivery_charge === 0 ? 'FREE' : formatINR(order.delivery_charge)}
                  </span>
                </div>
                {order.discount_amount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount</span>
                    <span>-{formatINR(order.discount_amount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-base font-bold text-[#234B36] pt-2">
                  <span>Grand Total</span>
                  <span>{formatINR(order.grand_total)}</span>
                </div>
              </div>
            </div>

            <div className="rounded-3xl bg-white border border-[#234B36]/10 p-6 shadow-xs space-y-3">
              <h2 className="font-display text-lg font-semibold text-[#234B36]">
                Order Status Timeline
              </h2>
              <div className="space-y-3">
                {history.map((h) => (
                  <div key={h.id} className="flex items-start gap-3 text-sm">
                    <CheckCircle2 className="h-4 w-4 text-[#234B36] mt-0.5 shrink-0" />
                    <div>
                      <p className="font-semibold">{h.new_status}</p>
                      {h.note && <p className="text-xs text-[#26352B]/75">{h.note}</p>}
                      <p className="text-[11px] text-[#26352B]/55">
                        {formatDateTime(h.created_at)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </CustomerLayout>
  );
};
