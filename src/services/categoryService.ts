import { assertSupabaseConfigured, supabase } from '../lib/supabase';
import type { Category } from '../types';

export const categoryService = {
  async getCategories(includeInactive = false): Promise<Category[]> {
    assertSupabaseConfigured();
    let query = supabase
      .from('categories')
      .select('*, products(count)')
      .order('display_order', { ascending: true })
      .order('name', { ascending: true });

    if (!includeInactive) {
      query = query.eq('is_active', true);
    }

    const { data, error } = await query;
    if (error) throw error;

    return ((data as Array<Category & { products?: Array<{ count: number }> }>) || []).map(
      (row) => ({
        ...row,
        product_count: row.products?.[0]?.count ?? 0,
      })
    );
  },

  async getCategoryBySlug(slug: string): Promise<Category | null> {
    assertSupabaseConfigured();
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .eq('slug', slug)
      .maybeSingle();
    if (error) throw error;
    return data as Category | null;
  },

  async saveCategory(
    category: Partial<Category> & { name: string; slug: string }
  ): Promise<Category> {
    assertSupabaseConfigured();
    const basePayload = {
      name: category.name,
      slug: category.slug,
      description: category.description ?? '',
      image_url: category.image_url ?? '',
      image_path: category.image_path ?? '',
      icon_name: category.icon_name ?? 'ShoppingBasket',
      display_order: category.display_order ?? 0,
      is_active: category.is_active ?? true,
    };

    const bilingualPayload = {
      ...basePayload,
      name_ta: category.name_ta ?? '',
      description_ta: category.description_ta ?? '',
    };

    const isMissingColumnErr = (err: { code?: string; message?: string } | null) => {
      const msg = `${err?.code || ''} ${err?.message || ''}`.toLowerCase();
      return msg.includes('column') || msg.includes('pgrst204') || msg.includes('42703');
    };

    if (category.id) {
      let { data, error } = await supabase
        .from('categories')
        .update(bilingualPayload)
        .eq('id', category.id)
        .select('*')
        .single();

      if (error && isMissingColumnErr(error)) {
        const retry = await supabase
          .from('categories')
          .update(basePayload)
          .eq('id', category.id)
          .select('*')
          .single();
        data = retry.data;
        error = retry.error;
      }

      if (error) throw error;
      await supabase.from('admin_activity_logs').insert({
        action: 'category_updated',
        entity_type: 'category',
        entity_id: data.id,
        details: { name: data.name },
      });
      return data as Category;
    }

    let { data, error } = await supabase
      .from('categories')
      .insert(bilingualPayload)
      .select('*')
      .single();

    if (error && isMissingColumnErr(error)) {
      const retry = await supabase
        .from('categories')
        .insert(basePayload)
        .select('*')
        .single();
      data = retry.data;
      error = retry.error;
    }

    if (error) throw error;
    await supabase.from('admin_activity_logs').insert({
      action: 'category_created',
      entity_type: 'category',
      entity_id: data.id,
      details: { name: data.name },
    });
    return data as Category;
  },

  async deleteCategory(id: string): Promise<void> {
    assertSupabaseConfigured();
    const { count, error: countError } = await supabase
      .from('products')
      .select('id', { count: 'exact', head: true })
      .eq('category_id', id);

    if (countError) throw countError;
    if ((count ?? 0) > 0) {
      throw new Error(
        `Cannot delete this category because it contains ${count} product(s). Please reassign or remove those products first.`
      );
    }

    const { error } = await supabase.from('categories').delete().eq('id', id);
    if (error) throw error;
    await supabase.from('admin_activity_logs').insert({
      action: 'category_deleted',
      entity_type: 'category',
      entity_id: id,
    });
  },
};
