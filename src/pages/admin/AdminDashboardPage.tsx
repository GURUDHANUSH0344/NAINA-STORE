import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  ClipboardList,
  IndianRupee,
  MessageSquare,
  Package,
  Plus,
  ShoppingBag,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { orderService } from '../../services/orderService';
import { productService } from '../../services/productService';
import { messageService } from '../../services/messageService';
import { formatDateTime, formatINR } from '../../utils/format';
import { getLocalizedProductName, getLocalizedUnit } from '../../utils/localize';
import { OrderStatusBadge } from '../../components/common/StatusBadge';
import type { Order, Product } from '../../types';

export const AdminDashboardPage: React.FC = () => {
  const { t, i18n } = useTranslation('admin');
  const lang = i18n.language || 'en';

  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [ordersData, prodData, convData] = await Promise.all([
          orderService.getAllOrdersAdmin(),
          productService.getProducts({ includeUnavailable: true, pageSize: 200 }),
          messageService.getAllConversationsAdmin(),
        ]);
        setOrders(ordersData);
        setProducts(prodData.products);
        setUnreadMessages(convData.reduce((sum, c) => sum + (c.unread_by_admin || 0), 0));
      } catch {
        // Handled cleanly in UI
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const pendingOrders = orders.filter((o) => o.order_status === 'Pending');
  const paidOrders = orders.filter(
    (o) => o.order_status !== 'Cancelled' && o.payment_status === 'Paid'
  );
  const totalRevenue = paidOrders.reduce((s, o) => s + o.grand_total, 0);
  const lowStockProducts = products.filter(
    (p) => p.stock_quantity <= p.low_stock_threshold
  );

  const stats = [
    {
      label: t('dashboard.stats.totalOrders'),
      value: orders.length,
      icon: ClipboardList,
      tone: 'bg-[#DCE8D9] text-[#234B36]',
      link: '/admin/orders',
    },
    {
      label: t('dashboard.stats.pendingOrders'),
      value: pendingOrders.length,
      icon: ShoppingBag,
      tone: 'bg-amber-100 text-amber-800',
      link: '/admin/orders',
    },
    {
      label: t('dashboard.stats.collectedSales'),
      value: formatINR(totalRevenue),
      icon: IndianRupee,
      tone: 'bg-[#F1E8D5] text-[#A47752]',
      link: '/admin/reports',
    },
    {
      label: t('dashboard.stats.totalProducts'),
      value: products.length,
      icon: Package,
      tone: 'bg-blue-50 text-blue-700',
      link: '/admin/products',
    },
    {
      label: t('dashboard.stats.lowStock'),
      value: lowStockProducts.length,
      icon: AlertTriangle,
      tone: 'bg-red-50 text-red-700',
      link: '/admin/inventory',
    },
    {
      label: t('dashboard.stats.unreadMessages'),
      value: unreadMessages,
      icon: MessageSquare,
      tone: 'bg-purple-50 text-purple-700',
      link: '/admin/messages',
    },
  ];

  return (
    <AdminLayout title={t('dashboard.title')} subtitle={t('dashboard.subtitle')}>
      <div className="space-y-6">
        {/* Quick actions */}
        <div className="flex flex-wrap gap-3">
          <Link
            to="/admin/products/add"
            className="inline-flex items-center gap-2 rounded-xl bg-[#234B36] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1a3828] transition shadow-xs"
          >
            <Plus className="h-4 w-4" />
            {t('dashboard.addNewProduct')}
          </Link>
          <Link
            to="/admin/orders"
            className="inline-flex items-center gap-2 rounded-xl border border-[#234B36]/20 bg-white px-4 py-2.5 text-sm font-medium text-[#234B36] hover:bg-[#DCE8D9]/40 transition"
          >
            <ClipboardList className="h-4 w-4" />
            {t('dashboard.manageOrders')}
          </Link>
          <Link
            to="/admin/settings"
            className="inline-flex items-center gap-2 rounded-xl border border-[#234B36]/20 bg-white px-4 py-2.5 text-sm font-medium text-[#234B36] hover:bg-[#DCE8D9]/40 transition"
          >
            {t('dashboard.editStoreName')}
          </Link>
          <Link
            to="/admin/inventory"
            className="inline-flex items-center gap-2 rounded-xl border border-[#234B36]/20 bg-white px-4 py-2.5 text-sm font-medium text-[#234B36] hover:bg-[#DCE8D9]/40 transition"
          >
            <Boxes className="h-4 w-4" />
            {t('dashboard.updateStock')}
          </Link>
        </div>

        {/* Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <Link
                key={stat.label}
                to={stat.link}
                className="rounded-2xl bg-white p-5 border border-[#234B36]/10 shadow-xs hover:shadow-md transition flex items-center justify-between"
              >
                <div>
                  <p className="text-xs font-medium text-[#26352B]/65">{stat.label}</p>
                  <p className="mt-1 font-display text-2xl font-bold text-[#26352B]">
                    {loading ? '—' : stat.value}
                  </p>
                </div>
                <div className={`rounded-2xl p-3 ${stat.tone}`}>
                  <Icon className="h-6 w-6" />
                </div>
              </Link>
            );
          })}
        </div>

        {/* Recent Orders & Low Stock Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="rounded-2xl bg-white border border-[#234B36]/10 p-5 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-lg font-semibold text-[#234B36]">
                {t('dashboard.recentOrders')}
              </h2>
              <Link
                to="/admin/orders"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#234B36] hover:underline"
              >
                {t('dashboard.viewAll')} <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            {orders.length === 0 ? (
              <p className="text-sm text-[#26352B]/60 py-6 text-center">
                {t('dashboard.noOrdersYet')}
              </p>
            ) : (
              <div className="divide-y divide-gray-100">
                {orders.slice(0, 6).map((order) => (
                  <Link
                    key={order.id}
                    to={`/admin/orders/${order.id}`}
                    className="py-3 flex items-center justify-between gap-3 hover:bg-[#F1E8D5]/30 px-2 rounded-xl transition"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#26352B] truncate">
                        {order.order_number} · {order.customer_name}
                      </p>
                      <p className="text-xs text-[#26352B]/60">
                        {formatDateTime(order.created_at)} · {order.order_source.toUpperCase()}
                      </p>
                    </div>
                    <div className="text-right shrink-0 space-y-1">
                      <p className="text-sm font-bold text-[#234B36]">
                        {formatINR(order.grand_total)}
                      </p>
                      <OrderStatusBadge status={order.order_status} />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-2xl bg-white border border-[#234B36]/10 p-5 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-lg font-semibold text-[#234B36]">
                {t('dashboard.lowStockAlerts')}
              </h2>
              <Link
                to="/admin/inventory"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#234B36] hover:underline"
              >
                {t('dashboard.manageInventory')} <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            {lowStockProducts.length === 0 ? (
              <p className="text-sm text-[#26352B]/60 py-6 text-center">
                {t('dashboard.allStockHealthy')}
              </p>
            ) : (
              <div className="divide-y divide-gray-100">
                {lowStockProducts.slice(0, 6).map((prod) => (
                  <div key={prod.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#26352B] truncate">
                        {getLocalizedProductName(prod, lang)}
                      </p>
                      <p className="text-xs text-[#26352B]/60">
                        {prod.low_stock_threshold} {getLocalizedUnit(prod.unit, lang)}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                        prod.stock_quantity <= 0
                          ? 'bg-red-100 text-red-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {prod.stock_quantity} {getLocalizedUnit(prod.unit, lang)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </AdminLayout>
  );
};
