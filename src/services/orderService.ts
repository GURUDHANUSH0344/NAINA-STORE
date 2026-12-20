import { assertSupabaseConfigured, supabase } from '../lib/supabase';
import type { Order, OrderItem, OrderStatus, OrderStatusHistory, PaymentStatus } from '../types';

export interface PlaceOrderInput {
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  deliveryAddress: string;
  areaLocality: string;
  landmark?: string;
  deliveryInstructions?: string;
  items: Array<{ product_id: string; quantity: number }>;
  offerId?: string | null;
  orderSource?: 'website' | 'whatsapp';
}

export interface PlaceOrderResult {
  order_id: string;
  order_number: string;
  access_token: string;
  subtotal: number;
  delivery_charge: number;
  discount_amount: number;
  grand_total: number;
  order_status: OrderStatus;
  payment_method: 'COD';
}

export const orderService = {
  async placeCodOrder(input: PlaceOrderInput): Promise<PlaceOrderResult> {
    assertSupabaseConfigured();
    const { data, error } = await supabase.rpc('place_cod_order', {
      p_customer_name: input.customerName,
      p_customer_phone: input.customerPhone,
      p_customer_email: input.customerEmail || '',
      p_delivery_address: input.deliveryAddress,
      p_area_locality: input.areaLocality,
      p_landmark: input.landmark || '',
      p_delivery_instructions: input.deliveryInstructions || '',
      p_items: input.items,
      p_offer_id: input.offerId || null,
      p_order_source: input.orderSource || 'website',
    });
    if (error) throw error;
    return data as PlaceOrderResult;
  },

  async getOrderDetails(
    orderId: string,
    accessToken?: string | null
  ): Promise<{ order: Order; items: OrderItem[]; history: OrderStatusHistory[] } | null> {
    assertSupabaseConfigured();
    const { data, error } = await supabase.rpc('get_order_by_token', {
      p_order_id: orderId,
      p_access_token: accessToken ?? null,
    });
    if (error) throw error;
    if (!data) return null;
    const result = data as {
      order: Order;
      items: OrderItem[];
      history: OrderStatusHistory[];
    };
    return {
      order: {
        ...result.order,
        subtotal: Number(result.order.subtotal),
        delivery_charge: Number(result.order.delivery_charge),
        discount_amount: Number(result.order.discount_amount),
        grand_total: Number(result.order.grand_total),
      },
      items: (result.items || []).map((i) => ({
        ...i,
        unit_price: Number(i.unit_price),
        quantity: Number(i.quantity),
        line_total: Number(i.line_total),
      })),
      history: result.history || [],
    };
  },

  async getMyOrders(userId: string): Promise<Order[]> {
    assertSupabaseConfigured();
    const { data, error } = await supabase
      .from('orders')
      .select('*, items:order_items(*)')
      .eq('customer_id', userId)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return ((data as Order[]) || []).map((o) => ({
      ...o,
      subtotal: Number(o.subtotal),
      delivery_charge: Number(o.delivery_charge),
      discount_amount: Number(o.discount_amount),
      grand_total: Number(o.grand_total),
    }));
  },

  async getAllOrdersAdmin(filters?: {
    status?: string;
    search?: string;
    source?: string;
  }): Promise<Order[]> {
    assertSupabaseConfigured();
    let query = supabase
      .from('orders')
      .select('*, items:order_items(*)')
      .order('created_at', { ascending: false });

    if (filters?.status && filters.status !== 'ALL') {
      query = query.eq('order_status', filters.status);
    }
    if (filters?.source && filters.source !== 'ALL') {
      query = query.eq('order_source', filters.source);
    }
    if (filters?.search && filters.search.trim()) {
      const s = filters.search.trim();
      query = query.or(
        `order_number.ilike.%${s}%,customer_name.ilike.%${s}%,customer_phone.ilike.%${s}%`
      );
    }

    const { data, error } = await query;
    if (error) throw error;
    return ((data as Order[]) || []).map((o) => ({
      ...o,
      subtotal: Number(o.subtotal),
      delivery_charge: Number(o.delivery_charge),
      discount_amount: Number(o.discount_amount),
      grand_total: Number(o.grand_total),
    }));
  },

  async updateOrderStatusAdmin(params: {
    orderId: string;
    newStatus: OrderStatus;
    note?: string;
    paymentStatus?: PaymentStatus;
  }): Promise<void> {
    assertSupabaseConfigured();
    const { error } = await supabase.rpc('admin_update_order_status', {
      p_order_id: params.orderId,
      p_new_status: params.newStatus,
      p_note: params.note || '',
      p_payment_status: params.paymentStatus ?? null,
    });
    if (error) throw error;
  },
};
