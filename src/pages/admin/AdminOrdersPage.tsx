import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, MessageCircle, Plus, Search, X } from 'lucide-react';
import { toast } from 'sonner';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { OrderStatusBadge, PaymentStatusBadge } from '../../components/common/StatusBadge';
import { orderService } from '../../services/orderService';
import { productService } from '../../services/productService';
import { formatDateTime, formatINR } from '../../utils/format';
import { useTranslation } from 'react-i18next';
import type { Order, Product } from '../../types';

export const AdminOrdersPage: React.FC = () => {
  const { t } = useTranslation(['admin', 'common']);
  const [orders, setOrders] = useState<Order[]>([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sourceFilter, setSourceFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  // Manual WhatsApp order modal
  const [waModalOpen, setWaModalOpen] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [waName, setWaName] = useState('');
  const [waPhone, setWaPhone] = useState('');
  const [waAddress, setWaAddress] = useState('');
  const [waArea, setWaArea] = useState('');
  const [waItems, setWaItems] = useState<Array<{ product_id: string; quantity: number }>>([]);
  const [submittingWa, setSubmittingWa] = useState(false);

  const loadOrders = async () => {
    setLoading(true);
    try {
      const data = await orderService.getAllOrdersAdmin({
        status: statusFilter,
        source: sourceFilter,
        search,
      });
      setOrders(data);
    } catch {
      toast.error('Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, [statusFilter, sourceFilter]);

  const openWaModal = async () => {
    setWaModalOpen(true);
    if (products.length === 0) {
      const res = await productService.getProducts({ includeUnavailable: false, pageSize: 200 });
      setProducts(res.products);
      if (res.products.length > 0) {
        setWaItems([{ product_id: res.products[0].id, quantity: 1 }]);
      }
    }
  };

  const handleRecordWhatsAppOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (waItems.length === 0) {
      toast.error('Add at least one product');
      return;
    }
    setSubmittingWa(true);
    try {
      const res = await orderService.placeCodOrder({
        customerName: waName,
        customerPhone: waPhone,
        deliveryAddress: waAddress,
        areaLocality: waArea,
        items: waItems,
        orderSource: 'whatsapp',
      });
      toast.success(`WhatsApp Order ${res.order_number} recorded!`);
      setWaModalOpen(false);
      setWaName('');
      setWaPhone('');
      setWaAddress('');
      setWaArea('');
      await loadOrders();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to record WhatsApp order');
    } finally {
      setSubmittingWa(false);
    }
  };

  return (
    <AdminLayout
      title={t('admin:orders.title')}
      subtitle={t('admin:orders.subtitle')}
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                loadOrders();
              }}
              className="relative"
            >
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#A47752]" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('admin:orders.searchPlaceholder')}
                className="rounded-xl border border-[#234B36]/20 bg-white pl-9 pr-3 py-2 text-sm"
              />
            </form>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-[#234B36]/20 bg-white px-3 py-2 text-sm"
            >
              <option value="ALL">{t('admin:orders.allStatuses')}</option>
              <option value="Pending">{t('common:status.order.Pending')}</option>
              <option value="Confirmed">{t('common:status.order.Confirmed')}</option>
              <option value="Preparing">{t('common:status.order.Preparing')}</option>
              <option value="Out for Delivery">{t('common:status.order.Out for Delivery')}</option>
              <option value="Delivered">{t('common:status.order.Delivered')}</option>
              <option value="Cancelled">{t('common:status.order.Cancelled')}</option>
            </select>

            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              className="rounded-xl border border-[#234B36]/20 bg-white px-3 py-2 text-sm"
            >
              <option value="ALL">{t('admin:orders.allSources')}</option>
              <option value="website">{t('admin:orders.websiteCheckout')}</option>
              <option value="whatsapp">{t('admin:orders.whatsappOrder')}</option>
            </select>
          </div>

          <button
            type="button"
            onClick={openWaModal}
            className="inline-flex items-center gap-2 rounded-xl bg-[#234B36] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1a3828]"
          >
            <MessageCircle className="h-4 w-4" />
            {t('admin:orders.recordWhatsapp')}
          </button>
        </div>

        {/* Mobile Card View */}
        <div className="md:hidden space-y-3">
          {loading ? (
            <div className="rounded-2xl bg-white p-6 text-center text-sm text-[#26352B]/60">
              {t('common:actions.loading')}
            </div>
          ) : orders.length === 0 ? (
            <div className="rounded-2xl bg-white p-8 text-center text-sm text-[#26352B]/60">
              {t('admin:orders.noOrders')}
            </div>
          ) : (
            orders.map((order) => (
              <div
                key={order.id}
                className="rounded-2xl bg-white border border-[#234B36]/10 p-4 space-y-2.5 shadow-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-sm text-[#234B36]">{order.order_number}</p>
                    <p className="text-xs text-[#26352B]/60">
                      {formatDateTime(order.created_at)} · {order.order_source.toUpperCase()}
                    </p>
                  </div>
                  <OrderStatusBadge status={order.order_status} />
                </div>
                <div className="text-xs text-[#26352B]">
                  <p className="font-semibold">{order.customer_name}</p>
                  <p className="text-[#26352B]/70">{order.customer_phone}</p>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-[#234B36]">
                      {formatINR(order.grand_total)}
                    </span>
                    <PaymentStatusBadge status={order.payment_status} />
                  </div>
                  <Link
                    to={`/admin/orders/${order.id}`}
                    className="inline-flex items-center gap-1 rounded-xl border border-[#234B36]/20 px-3 py-1.5 text-xs font-semibold text-[#234B36] hover:bg-[#F1E8D5]"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    {t('admin:orders.manage')}
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Tablet & Desktop Table */}
        <div className="hidden md:block rounded-2xl bg-white border border-[#234B36]/10 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F1E8D5]/60 text-xs uppercase text-[#26352B]/70">
                <tr>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Items</th>
                  <th className="px-4 py-3">Total (COD)</th>
                  <th className="px-4 py-3">Order Status</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-[#26352B]/60">
                      Loading orders...
                    </td>
                  </tr>
                ) : orders.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-[#26352B]/60">
                      No matching orders found.
                    </td>
                  </tr>
                ) : (
                  orders.map((order) => (
                    <tr key={order.id} className="hover:bg-[#F1E8D5]/20">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#234B36]">{order.order_number}</p>
                        <p className="text-xs text-[#26352B]/60">
                          {formatDateTime(order.created_at)} · {order.order_source.toUpperCase()}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-[#26352B]">{order.customer_name}</p>
                        <p className="text-xs text-[#26352B]/65">{order.customer_phone}</p>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {order.items?.length || 0} item(s)
                      </td>
                      <td className="px-4 py-3 font-bold text-[#234B36]">
                        {formatINR(order.grand_total)}
                      </td>
                      <td className="px-4 py-3">
                        <OrderStatusBadge status={order.order_status} />
                      </td>
                      <td className="px-4 py-3">
                        <PaymentStatusBadge status={order.payment_status} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          to={`/admin/orders/${order.id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#234B36]/20 px-3 py-1.5 text-xs font-semibold text-[#234B36] hover:bg-[#F1E8D5]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Manage
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Record WhatsApp Order Modal */}
      {waModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleRecordWhatsAppOrder}
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#234B36]">
                Record Confirmed WhatsApp Order
              </h3>
              <button
                type="button"
                onClick={() => setWaModalOpen(false)}
                className="rounded-lg p-1 hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Customer Name *</label>
                <input
                  type="text"
                  required
                  value={waName}
                  onChange={(e) => setWaName(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Phone Number *</label>
                <input
                  type="text"
                  required
                  value={waPhone}
                  onChange={(e) => setWaPhone(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium mb-1">Delivery Address *</label>
                <input
                  type="text"
                  required
                  value={waAddress}
                  onChange={(e) => setWaAddress(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium mb-1">Area / Locality</label>
                <input
                  type="text"
                  value={waArea}
                  onChange={(e) => setWaArea(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-[#234B36]">Products</label>
                <button
                  type="button"
                  onClick={() =>
                    products[0] &&
                    setWaItems([...waItems, { product_id: products[0].id, quantity: 1 }])
                  }
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#234B36]"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Row
                </button>
              </div>
              {waItems.map((item, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <select
                    value={item.product_id}
                    onChange={(e) =>
                      setWaItems(
                        waItems.map((it, i) =>
                          i === idx ? { ...it, product_id: e.target.value } : it
                        )
                      )
                    }
                    className="flex-1 rounded-xl border border-gray-200 px-3 py-2 text-sm"
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({formatINR(p.price)}/{p.unit})
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={item.quantity}
                    onChange={(e) =>
                      setWaItems(
                        waItems.map((it, i) =>
                          i === idx ? { ...it, quantity: Number(e.target.value) || 1 } : it
                        )
                      )
                    }
                    className="w-20 rounded-xl border border-gray-200 px-2 py-2 text-sm text-center"
                  />
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setWaModalOpen(false)}
                className="rounded-xl border border-gray-200 px-4 py-2 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingWa}
                className="rounded-xl bg-[#234B36] px-4 py-2 text-sm font-semibold text-white"
              >
                {submittingWa ? 'Recording...' : 'Create COD Order'}
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminLayout>
  );
};
