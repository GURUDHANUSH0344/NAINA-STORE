import { assertSupabaseConfigured, supabase } from '../lib/supabase';
import type { Product } from '../types';

export const inventoryService = {
  async getInventoryList(): Promise<Product[]> {
    assertSupabaseConfigured();
    const { data, error } = await supabase
      .from('products')
      .select('*, category:categories(id, name, slug), images:product_images(*)')
      .order('stock_quantity', { ascending: true })
      .order('name', { ascending: true });
    if (error) throw error;
    return ((data as Product[]) || []).map((p) => ({
      ...p,
      price: Number(p.price),
      stock_quantity: Number(p.stock_quantity),
      low_stock_threshold: Number(p.low_stock_threshold),
    }));
  },

  async updateStock(params: {
    productId: string;
    stockQuantity: number;
    lowStockThreshold?: number;
    isAvailable?: boolean;
  }): Promise<Product> {
    assertSupabaseConfigured();
    if (params.stockQuantity < 0) {
      throw new Error('Stock quantity cannot be negative.');
    }

    const updates: Record<string, unknown> = {
      stock_quantity: params.stockQuantity,
    };
    if (params.lowStockThreshold !== undefined) {
      updates.low_stock_threshold = params.lowStockThreshold;
    }
    if (params.isAvailable !== undefined) {
      updates.is_available = params.isAvailable;
    }

    const { data, error } = await supabase
      .from('products')
      .update(updates)
      .eq('id', params.productId)
      .select('*')
      .single();
    if (error) throw error;

    const { data: userData } = await supabase.auth.getUser();
    await supabase.from('admin_activity_logs').insert({
      admin_id: userData.user?.id || null,
      admin_email: userData.user?.email || '',
      action: 'inventory_updated',
      entity_type: 'product',
      entity_id: params.productId,
      details: updates,
    });

    return data as Product;
  },
};
