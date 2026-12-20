import { assertSupabaseConfigured, supabase } from '../lib/supabase';
import type { AdminActivityLog, Order, Profile } from '../types';

export interface CustomerSummary {
  key: string;
  name: string;
  phone: string;
  email: string;
  orderCount: number;
  totalSpent: number;
  lastOrderDate: string;
  address: string;
  recentOrders: Order[];
}

export const analyticsService = {
  async getCustomersSummary(): Promise<CustomerSummary[]> {
    assertSupabaseConfigured();
    const [ordersRes, profilesRes] = await Promise.all([
      supabase.from('orders').select('*').order('created_at', { ascending: false }),
      supabase.from('profiles').select('*').eq('role', 'customer'),
    ]);

    if (ordersRes.error) throw ordersRes.error;
    const orders = (ordersRes.data as Order[]) || [];
    const profiles = (profilesRes.data as Profile[]) || [];

    const map = new Map<string, CustomerSummary>();

    profiles.forEach((p) => {
      const key = p.phone || p.email || p.id;
      map.set(key, {
        key,
        name: p.full_name || 'Registered Customer',
        phone: p.phone || '',
        email: p.email || '',
        orderCount: 0,
        totalSpent: 0,
        lastOrderDate: p.created_at,
        address: '',
        recentOrders: [],
      });
    });

    orders.forEach((o) => {
      const key = o.customer_phone || o.customer_email || o.customer_id || o.id;
      const existing = map.get(key) || {
        key,
        name: o.customer_name,
        phone: o.customer_phone,
        email: o.customer_email || '',
        orderCount: 0,
        totalSpent: 0,
        lastOrderDate: o.created_at,
        address: `${o.delivery_address}${o.area_locality ? ', ' + o.area_locality : ''}`,
        recentOrders: [],
      };
      existing.orderCount += 1;
      if (o.order_status !== 'Cancelled') {
        existing.totalSpent += Number(o.grand_total);
      }
      if (!existing.address) {
        existing.address = `${o.delivery_address}${o.area_locality ? ', ' + o.area_locality : ''}`;
      }
      if (new Date(o.created_at) > new Date(existing.lastOrderDate)) {
        existing.lastOrderDate = o.created_at;
      }
      if (existing.recentOrders.length < 5) {
        existing.recentOrders.push(o);
      }
      map.set(key, existing);
    });

    return Array.from(map.values()).sort((a, b) => b.totalSpent - a.totalSpent);
  },

  async getActivityLogs(limit = 100): Promise<AdminActivityLog[]> {
    assertSupabaseConfigured();
    const { data, error } = await supabase
      .from('admin_activity_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);
    if (error) throw error;
    return (data as AdminActivityLog[]) || [];
  },
};
