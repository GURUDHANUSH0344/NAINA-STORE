import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Users } from 'lucide-react';
import { toast } from 'sonner';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { analyticsService, type CustomerSummary } from '../../services/analyticsService';
import { formatDate, formatINR } from '../../utils/format';

export const AdminCustomersPage: React.FC = () => {
  const [customers, setCustomers] = useState<CustomerSummary[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    analyticsService
      .getCustomersSummary()
      .then(setCustomers)
      .catch(() => toast.error('Failed to load customers'))
      .finally(() => setLoading(false));
  }, []);

  const filtered = customers.filter((c) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.phone.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q)
    );
  });

  return (
    <AdminLayout
      title="Customer Management"
      subtitle="View registered and guest customer order history and delivery details"
    >
      <div className="space-y-5">
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#A47752]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, phone, or email..."
            className="w-full rounded-xl border border-[#234B36]/20 bg-white pl-9 pr-3 py-2 text-sm"
          />
        </div>

        <div className="rounded-2xl bg-white border border-[#234B36]/10 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F1E8D5]/60 text-xs uppercase text-[#26352B]/70">
                <tr>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Delivery Address</th>
                  <th className="px-4 py-3">Orders</th>
                  <th className="px-4 py-3">Total Value</th>
                  <th className="px-4 py-3">Recent Order</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-[#26352B]/60">
                      Loading customer directory...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-[#26352B]/60">
                      <Users className="h-8 w-8 mx-auto mb-2 opacity-40" />
                      No customers found.
                    </td>
                  </tr>
                ) : (
                  filtered.map((c) => (
                    <tr key={c.key} className="hover:bg-[#F1E8D5]/20">
                      <td className="px-4 py-3 font-semibold text-[#26352B]">{c.name}</td>
                      <td className="px-4 py-3 text-xs">
                        <p>{c.phone || '—'}</p>
                        <p className="text-[#26352B]/60">{c.email}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#26352B]/75 max-w-xs truncate">
                        {c.address || '—'}
                      </td>
                      <td className="px-4 py-3 font-semibold">{c.orderCount}</td>
                      <td className="px-4 py-3 font-bold text-[#234B36]">
                        {formatINR(c.totalSpent)}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {c.recentOrders[0] ? (
                          <Link
                            to={`/admin/orders/${c.recentOrders[0].id}`}
                            className="text-[#234B36] font-medium hover:underline"
                          >
                            {c.recentOrders[0].order_number} ({formatDate(c.lastOrderDate)})
                          </Link>
                        ) : (
                          'Registered'
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};
