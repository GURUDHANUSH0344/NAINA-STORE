import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, MapPin, Phone, User } from 'lucide-react';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { OrderStatusBadge, PaymentStatusBadge } from '../../components/common/StatusBadge';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { orderService } from '../../services/orderService';
import { formatDateTime, formatINR } from '../../utils/format';
import type { Order, OrderItem, OrderStatus, OrderStatusHistory, PaymentStatus } from '../../types';

const STATUS_ACTIONS: Array<{ status: OrderStatus; label: string }> = [
  { status: 'Confirmed', label: 'Confirm Order' },
  { status: 'Preparing', label: 'Start Preparing' },
  { status: 'Out for Delivery', label: 'Mark Out for Delivery' },
  { status: 'Delivered', label: 'Mark Delivered' },
];

export const AdminOrderDetailPage: React.FC = () => {
  const { t } = useTranslation(['admin', 'common']);
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [order, setOrder] = useState<Order | null>(null);
  const [items, setItems] = useState<OrderItem[]>([]);
  const [history, setHistory] = useState<OrderStatusHistory[]>([]);
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);

  const load = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await orderService.getOrderDetails(id);
      if (!res) {
        toast.error('Order not found');
        navigate('/admin/orders');
        return;
      }
      setOrder(res.order);
      setItems(res.items);
      setHistory(res.history);
    } catch {
      toast.error('Failed to load order details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [id]);

  const handleStatusChange = async (newStatus: OrderStatus, paymentStatus?: PaymentStatus) => {
    if (!order) return;
    setUpdating(true);
    try {
      await orderService.updateOrderStatusAdmin({
        orderId: order.id,
        newStatus,
        note: note.trim(),
        paymentStatus,
      });
      toast.success(`Order updated to ${newStatus}`);
      setNote('');
      setCancelModalOpen(false);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update order');
    } finally {
      setUpdating(false);
    }
  };

  return (
    <AdminLayout
      title={order ? `${order.order_number}` : t('admin:orders.title')}
      subtitle={t('admin:orders.subtitle')}
    >
      <div className="space-y-6">
        <button
          type="button"
          onClick={() => navigate('/admin/orders')}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#234B36] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Orders
        </button>

        {loading || !order ? (
          <div className="rounded-2xl bg-white p-10 text-center text-sm text-[#26352B]/65">
            Loading order details...
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              {/* Items Snapshot */}
              <section className="rounded-2xl bg-white border border-[#234B36]/10 p-6 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <h2 className="font-display text-lg font-semibold text-[#234B36]">
                    Ordered Items (Price Snapshot)
                  </h2>
                  <div className="flex items-center gap-2">
                    <OrderStatusBadge status={order.order_status} />
                    <PaymentStatusBadge status={order.payment_status} />
                  </div>
                </div>

                <div className="divide-y divide-gray-100">
                  {items.map((item) => (
                    <div key={item.id} className="py-3 flex items-center justify-between gap-4">
                      <div>
                        <p className="font-semibold text-sm text-[#26352B]">{item.product_name}</p>
                        <p className="text-xs text-[#26352B]/65">
                          {item.quantity} {item.unit} × {formatINR(item.unit_price)}
                        </p>
                      </div>
                      <p className="font-bold text-sm text-[#234B36]">
                        {formatINR(item.line_total)}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="mt-4 pt-4 border-t border-gray-200 space-y-1.5 text-sm">
                  <div className="flex justify-between">
                    <span className="text-[#26352B]/70">Subtotal</span>
                    <span>{formatINR(order.subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#26352B]/70">Delivery Charge</span>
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
                  <div className="flex justify-between text-base font-bold text-[#234B36] pt-2 border-t border-gray-100">
                    <span>Grand Total ({order.payment_method})</span>
                    <span>{formatINR(order.grand_total)}</span>
                  </div>
                </div>
              </section>

              {/* Status History */}
              <section className="rounded-2xl bg-white border border-[#234B36]/10 p-6 shadow-xs">
                <h2 className="font-display text-lg font-semibold text-[#234B36] mb-4">
                  Order Status History
                </h2>
                <div className="space-y-3">
                  {history.map((h) => (
                    <div key={h.id} className="flex items-start gap-3 text-sm">
                      <CheckCircle2 className="h-4 w-4 text-[#234B36] mt-0.5 shrink-0" />
                      <div>
                        <p className="font-semibold text-[#26352B]">
                          {h.previous_status ? `${h.previous_status} → ` : ''}
                          {h.new_status}
                        </p>
                        {h.note && <p className="text-xs text-[#26352B]/75">{h.note}</p>}
                        <p className="text-[11px] text-[#26352B]/50">
                          {formatDateTime(h.created_at)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            {/* Right Sidebar: Customer & Actions */}
            <div className="space-y-6">
              <section className="rounded-2xl bg-white border border-[#234B36]/10 p-6 shadow-xs space-y-3">
                <h2 className="font-display text-lg font-semibold text-[#234B36]">
                  Customer & Delivery
                </h2>
                <p className="flex items-center gap-2 text-sm font-medium">
                  <User className="h-4 w-4 text-[#A47752]" />
                  {order.customer_name}
                </p>
                <p className="flex items-center gap-2 text-sm">
                  <Phone className="h-4 w-4 text-[#A47752]" />
                  <a href={`tel:${order.customer_phone}`} className="text-[#234B36] hover:underline">
                    {order.customer_phone}
                  </a>
                </p>
                <p className="flex items-start gap-2 text-sm text-[#26352B]/80">
                  <MapPin className="h-4 w-4 text-[#A47752] shrink-0 mt-0.5" />
                  <span>
                    {order.delivery_address}
                    {order.area_locality ? `, ${order.area_locality}` : ''}
                    {order.landmark ? ` (Near ${order.landmark})` : ''}
                  </span>
                </p>
                {order.delivery_instructions && (
                  <p className="rounded-xl bg-[#F1E8D5]/60 p-3 text-xs text-[#26352B]">
                    <strong>Note:</strong> {order.delivery_instructions}
                  </p>
                )}
              </section>

              <section className="rounded-2xl bg-white border border-[#234B36]/10 p-6 shadow-xs space-y-3">
                <h2 className="font-display text-lg font-semibold text-[#234B36]">
                  Update Status & Payment
                </h2>

                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Optional status note (e.g. Dispatched with Ramesh)"
                  className="w-full rounded-xl border border-[#234B36]/20 px-3 py-2 text-xs"
                />

                <div className="space-y-2">
                  {STATUS_ACTIONS.map((act) => (
                    <button
                      key={act.status}
                      type="button"
                      disabled={updating || order.order_status === act.status}
                      onClick={() => handleStatusChange(act.status)}
                      className="w-full rounded-xl border border-[#234B36]/20 bg-[#F1E8D5]/40 px-4 py-2 text-xs font-semibold text-[#234B36] hover:bg-[#DCE8D9] disabled:opacity-40"
                    >
                      {act.label}
                    </button>
                  ))}

                  {order.payment_status !== 'Paid' && order.order_status !== 'Cancelled' && (
                    <button
                      type="button"
                      disabled={updating}
                      onClick={() => handleStatusChange('Delivered', 'Paid')}
                      className="w-full rounded-xl bg-[#234B36] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1a3828]"
                    >
                      Mark Delivered & COD Collected (Paid)
                    </button>
                  )}

                  {order.order_status !== 'Cancelled' && order.order_status !== 'Delivered' && (
                    <button
                      type="button"
                      disabled={updating}
                      onClick={() => setCancelModalOpen(true)}
                      className="w-full rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
                    >
                      Reject / Cancel Order (Restores Stock)
                    </button>
                  )}
                </div>
              </section>
            </div>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={cancelModalOpen}
        title="Cancel & Restore Stock?"
        description="Cancelling this order will automatically restore deducted product stock quantities in inventory."
        confirmLabel="Cancel Order"
        loading={updating}
        onConfirm={() => handleStatusChange('Cancelled', 'Cancelled')}
        onCancel={() => setCancelModalOpen(false)}
      />
    </AdminLayout>
  );
};
