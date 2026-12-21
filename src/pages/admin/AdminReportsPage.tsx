import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  LineChart,
  Line,
} from 'recharts';
import { Download } from 'lucide-react';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { orderService } from '../../services/orderService';
import { productService } from '../../services/productService';
import { exportToCsv, formatDate, formatINR } from '../../utils/format';
import type { Order, Product } from '../../types';

export const AdminReportsPage: React.FC = () => {
  const { t } = useTranslation('admin');
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  useEffect(() => {
    Promise.all([
      orderService.getAllOrdersAdmin(),
      productService.getProducts({ includeUnavailable: true, pageSize: 200 }),
    ])
      .then(([ord, prod]) => {
        setOrders(ord);
        setProducts(prod.products);
      })
      .catch(() => toast.error('Failed to load analytics'));
  }, []);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const d = o.created_at.slice(0, 10);
      if (fromDate && d < fromDate) return false;
      if (toDate && d > toDate) return false;
      return true;
    });
  }, [orders, fromDate, toDate]);

  // Only count completed & paid orders as completed sales (never cancelled/unpaid)
  const completedSalesOrders = filteredOrders.filter(
    (o) => o.order_status !== 'Cancelled' && o.payment_status === 'Paid'
  );

  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const weekAgo = new Date(now.getTime() - 7 * 86400000);
  const monthAgo = new Date(now.getTime() - 30 * 86400000);

  const totalSales = completedSalesOrders.reduce((s, o) => s + o.grand_total, 0);
  const todaySales = completedSalesOrders
    .filter((o) => o.created_at.slice(0, 10) === todayStr)
    .reduce((s, o) => s + o.grand_total, 0);
  const weeklySales = completedSalesOrders
    .filter((o) => new Date(o.created_at) >= weekAgo)
    .reduce((s, o) => s + o.grand_total, 0);
  const monthlySales = completedSalesOrders
    .filter((o) => new Date(o.created_at) >= monthAgo)
    .reduce((s, o) => s + o.grand_total, 0);

  const statusCounts = {
    total: filteredOrders.length,
    pending: filteredOrders.filter((o) => o.order_status === 'Pending').length,
    confirmed: filteredOrders.filter((o) => o.order_status === 'Confirmed').length,
    delivered: filteredOrders.filter((o) => o.order_status === 'Delivered').length,
    cancelled: filteredOrders.filter((o) => o.order_status === 'Cancelled').length,
  };

  // Daily sales chart data
  const dailyChartData = useMemo(() => {
    const byDate = new Map<string, number>();
    completedSalesOrders.forEach((o) => {
      const day = o.created_at.slice(0, 10);
      byDate.set(day, (byDate.get(day) || 0) + o.grand_total);
    });
    return Array.from(byDate.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-14)
      .map(([date, sales]) => ({ date: formatDate(date), sales }));
  }, [completedSalesOrders]);

  // Best selling products
  const bestSellingData = useMemo(() => {
    const map = new Map<string, { name: string; qty: number; revenue: number }>();
    filteredOrders
      .filter((o) => o.order_status !== 'Cancelled')
      .forEach((o) => {
        (o.items || []).forEach((item) => {
          const cur = map.get(item.product_name) || {
            name: item.product_name,
            qty: 0,
            revenue: 0,
          };
          cur.qty += Number(item.quantity);
          cur.revenue += Number(item.line_total);
          map.set(item.product_name, cur);
        });
      });
    return Array.from(map.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 8);
  }, [filteredOrders]);

  const lowStockCount = products.filter(
    (p) => p.stock_quantity <= p.low_stock_threshold
  ).length;

  const handleExportCsv = () => {
    if (filteredOrders.length === 0) {
      toast.info('No orders to export for the selected date range.');
      return;
    }
    exportToCsv(
      `naina-store-sales-report-${todayStr}.csv`,
      filteredOrders.map((o) => ({
        OrderNumber: o.order_number,
        Date: o.created_at,
        CustomerName: o.customer_name,
        Phone: o.customer_phone,
        Source: o.order_source,
        OrderStatus: o.order_status,
        PaymentMethod: o.payment_method,
        PaymentStatus: o.payment_status,
        Subtotal: o.subtotal,
        DeliveryCharge: o.delivery_charge,
        Discount: o.discount_amount,
        GrandTotal: o.grand_total,
      }))
    );
    toast.success('CSV report downloaded');
  };

  return (
    <AdminLayout
      title={t('reports.title')}
      subtitle={t('reports.subtitle')}
    >
      <div className="space-y-6">
        {/* Date Filters & Export */}
        <div className="rounded-2xl bg-white p-4 border border-[#234B36]/10 flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">From Date</label>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="rounded-xl border border-[#234B36]/20 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">To Date</label>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="rounded-xl border border-[#234B36]/20 px-3 py-2 text-sm"
              />
            </div>
            {(fromDate || toDate) && (
              <button
                type="button"
                onClick={() => {
                  setFromDate('');
                  setToDate('');
                }}
                className="mt-5 text-xs font-semibold text-[#A47752] hover:underline"
              >
                Clear Dates
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 rounded-xl bg-[#234B36] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1a3828]"
          >
            <Download className="h-4 w-4" />
            Export CSV Report
          </button>
        </div>

        {/* Sales KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total Paid Sales', value: formatINR(totalSales) },
            { label: "Today's Paid Sales", value: formatINR(todaySales) },
            { label: '7-Day Paid Sales', value: formatINR(weeklySales) },
            { label: '30-Day Paid Sales', value: formatINR(monthlySales) },
          ].map((k) => (
            <div
              key={k.label}
              className="rounded-2xl bg-white p-5 border border-[#234B36]/10 shadow-xs"
            >
              <p className="text-xs text-[#26352B]/65">{k.label}</p>
              <p className="mt-1 font-display text-2xl font-bold text-[#234B36]">{k.value}</p>
            </div>
          ))}
        </div>

        {/* Order Status KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            ['Total Orders', statusCounts.total],
            ['Pending', statusCounts.pending],
            ['Confirmed', statusCounts.confirmed],
            ['Delivered', statusCounts.delivered],
            ['Cancelled', statusCounts.cancelled],
            ['Low Stock Items', lowStockCount],
          ].map(([label, val]) => (
            <div
              key={String(label)}
              className="rounded-xl bg-[#F1E8D5]/60 p-4 border border-[#A47752]/20"
            >
              <p className="text-[11px] font-medium text-[#26352B]/70">{label}</p>
              <p className="text-xl font-bold text-[#234B36] mt-0.5">{val}</p>
            </div>
          ))}
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl bg-white p-5 border border-[#234B36]/10 shadow-xs">
            <h3 className="font-display text-base font-semibold text-[#234B36] mb-4">
              Daily Collected Sales Trend
            </h3>
            <div className="h-64">
              {dailyChartData.length === 0 ? (
                <div className="h-full flex items-center justify-center text-sm text-[#26352B]/55">
                  No paid orders yet in this date range.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={dailyChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(v) => formatINR(Number(v))} />
                    <Line
                      type="monotone"
                      dataKey="sales"
                      stroke="#234B36"
                      strokeWidth={2.5}
                      dot={{ fill: '#234B36' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="rounded-2xl bg-white p-5 border border-[#234B36]/10 shadow-xs">
            <h3 className="font-display text-base font-semibold text-[#234B36] mb-4">
              Best-Selling Products by Revenue
            </h3>
            <div className="h-64">
              {bestSellingData.length === 0 ? (
                <div className="h-full flex items-center justify-center text-sm text-[#26352B]/55">
                  No product order data yet.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={bestSellingData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(v) => formatINR(Number(v))} />
                    <Bar dataKey="revenue" fill="#A47752" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};
