import { assertSupabaseConfigured, supabase } from '../lib/supabase';
import type { Product, ProductImage } from '../types';
import { matchesBilingualSearch } from '../utils/localize';

export interface ProductQueryOptions {
  categoryId?: string;
  search?: string;
  includeUnavailable?: boolean;
  inStockOnly?: boolean;
  featuredOnly?: boolean;
  bestsellerOnly?: boolean;
  newArrivalOnly?: boolean;
  sortBy?: 'name_asc' | 'name_desc' | 'price_asc' | 'price_desc' | 'newest';
  page?: number;
  pageSize?: number;
}

export const productService = {
  async getProducts(options: ProductQueryOptions = {}): Promise<{
    products: Product[];
    total: number;
  }> {
    assertSupabaseConfigured();
    const {
      categoryId,
      search,
      includeUnavailable = false,
      inStockOnly = false,
      featuredOnly = false,
      bestsellerOnly = false,
      newArrivalOnly = false,
      sortBy = 'newest',
      page = 1,
      pageSize = 24,
    } = options;

    let query = supabase
      .from('products')
      .select('*, category:categories(*), images:product_images(*)', { count: 'exact' });

    if (!includeUnavailable) query = query.eq('is_available', true);
    if (inStockOnly) query = query.gt('stock_quantity', 0);
    if (categoryId) query = query.eq('category_id', categoryId);
    if (featuredOnly) query = query.eq('is_featured', true);
    if (bestsellerOnly) query = query.eq('is_bestseller', true);
    if (newArrivalOnly) query = query.eq('is_new_arrival', true);

    const hasSearch = Boolean(search && search.trim());

    switch (sortBy) {
      case 'name_asc':
        query = query.order('name', { ascending: true });
        break;
      case 'name_desc':
        query = query.order('name', { ascending: false });
        break;
      case 'price_asc':
        query = query.order('price', { ascending: true });
        break;
      case 'price_desc':
        query = query.order('price', { ascending: false });
        break;
      default:
        query = query.order('created_at', { ascending: false });
    }

    if (hasSearch) {
      // Fetch matching scope and apply bilingual matching across English, Tamil, and categories safely
      query = query.range(0, 299);
    } else {
      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;
      query = query.range(from, to);
    }

    const { data, count, error } = await query;
    if (error) throw error;

    let products = ((data as Product[]) || []).map((p) => ({
      ...p,
      price: Number(p.price),
      stock_quantity: Number(p.stock_quantity),
      low_stock_threshold: Number(p.low_stock_threshold),
      images: (p.images || []).sort((a, b) => {
        if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1;
        return a.display_order - b.display_order;
      }),
    }));

    if (hasSearch && search) {
      const filtered = products.filter((p) => matchesBilingualSearch(p, search));
      const from = (page - 1) * pageSize;
      return {
        products: filtered.slice(from, from + pageSize),
        total: filtered.length,
      };
    }

    return { products, total: count ?? products.length };
  },

  async getProductBySlug(slug: string): Promise<Product | null> {
    assertSupabaseConfigured();
    const { data, error } = await supabase
      .from('products')
      .select('*, category:categories(*), images:product_images(*)')
      .eq('slug', slug)
      .maybeSingle();
    if (error) throw error;
    if (!data) return null;
    const product = data as Product;
    return {
      ...product,
      price: Number(product.price),
      stock_quantity: Number(product.stock_quantity),
      low_stock_threshold: Number(product.low_stock_threshold),
      images: (product.images || []).sort((a, b) => {
        if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1;
        return a.display_order - b.display_order;
      }),
    };
  },

  async getProductById(id: string): Promise<Product | null> {
    assertSupabaseConfigured();
    const { data, error } = await supabase
      .from('products')
      .select('*, category:categories(*), images:product_images(*)')
      .eq('id', id)
      .maybeSingle();
    if (error) throw error;
    if (!data) return null;
    const product = data as Product;
    return {
      ...product,
      price: Number(product.price),
      stock_quantity: Number(product.stock_quantity),
      low_stock_threshold: Number(product.low_stock_threshold),
      images: (product.images || []).sort((a, b) => {
        if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1;
        return a.display_order - b.display_order;
      }),
    };
  },

  async saveProduct(
    product: Omit<Product, 'id' | 'created_at' | 'updated_at' | 'category' | 'images'> & {
      id?: string;
    }
  ): Promise<Product & { _missingTamilColumns?: boolean }> {
    assertSupabaseConfigured();
    const { data: userData } = await supabase.auth.getUser();

    const baseRow = {
      category_id: product.category_id,
      name: product.name,
      slug: product.slug,
      description: product.description,
      price: product.price,
      unit: product.unit,
      stock_quantity: product.stock_quantity,
      low_stock_threshold: product.low_stock_threshold,
      is_available: product.is_available,
      is_featured: product.is_featured,
      is_bestseller: product.is_bestseller,
      is_new_arrival: product.is_new_arrival,
    };

    const bilingualRow = {
      ...baseRow,
      name_ta: product.name_ta ?? '',
      description_ta: product.description_ta ?? '',
    };

    const isMissingColumnErr = (err: { code?: string; message?: string } | null) => {
      const msg = `${err?.code || ''} ${err?.message || ''}`.toLowerCase();
      return msg.includes('column') || msg.includes('pgrst204') || msg.includes('42703');
    };

    let missingTamilColumns = false;

    if (product.id) {
      const { data: previous } = await supabase
        .from('products')
        .select('price, stock_quantity')
        .eq('id', product.id)
        .maybeSingle();

      let { data, error } = await supabase
        .from('products')
        .update(bilingualRow)
        .eq('id', product.id)
        .select('*')
        .single();

      if (error && isMissingColumnErr(error)) {
        missingTamilColumns = true;
        const retry = await supabase
          .from('products')
          .update(baseRow)
          .eq('id', product.id)
          .select('*')
          .single();
        data = retry.data;
        error = retry.error;
      }

      if (error) throw error;

      const action =
        previous && Number(previous.price) !== Number(product.price)
          ? 'price_changed'
          : 'product_updated';

      await supabase.from('admin_activity_logs').insert({
        admin_id: userData.user?.id || null,
        admin_email: userData.user?.email || '',
        action,
        entity_type: 'product',
        entity_id: data.id,
        details: {
          name: data.name,
          price: data.price,
          previous_price: previous?.price,
          stock_quantity: data.stock_quantity,
        },
      });
      return { ...(data as Product), _missingTamilColumns: missingTamilColumns };
    }

    let { data, error } = await supabase
      .from('products')
      .insert(bilingualRow)
      .select('*')
      .single();

    if (error && isMissingColumnErr(error)) {
      missingTamilColumns = true;
      const retry = await supabase
        .from('products')
        .insert(baseRow)
        .select('*')
        .single();
      data = retry.data;
      error = retry.error;
    }

    if (error) throw error;

    await supabase.from('admin_activity_logs').insert({
      admin_id: userData.user?.id || null,
      admin_email: userData.user?.email || '',
      action: 'product_created',
      entity_type: 'product',
      entity_id: data.id,
      details: { name: data.name, price: data.price },
    });
    return { ...(data as Product), _missingTamilColumns: missingTamilColumns };
  },

  async deleteProduct(id: string): Promise<void> {
    assertSupabaseConfigured();
    const { data: userData } = await supabase.auth.getUser();
    const { error } = await supabase.from('products').delete().eq('id', id);
    if (error) throw error;
    await supabase.from('admin_activity_logs').insert({
      admin_id: userData.user?.id || null,
      admin_email: userData.user?.email || '',
      action: 'product_deleted',
      entity_type: 'product',
      entity_id: id,
    });
  },

  async addProductImage(params: {
    productId: string;
    imageUrl: string;
    storagePath: string;
    isPrimary: boolean;
    displayOrder: number;
    sourceProvider?: string;
    sourceImageId?: string;
    sourceUrl?: string;
    attribution?: string;
    importedAt?: string | null;
  }): Promise<ProductImage> {
    assertSupabaseConfigured();
    if (params.isPrimary) {
      await supabase
        .from('product_images')
        .update({ is_primary: false })
        .eq('product_id', params.productId);
    }

    const baseRow = {
      product_id: params.productId,
      image_url: params.imageUrl,
      storage_path: params.storagePath,
      is_primary: params.isPrimary,
      display_order: params.displayOrder,
    };

    const hasMetadata = Boolean(
      params.sourceProvider ||
        params.sourceImageId ||
        params.sourceUrl ||
        params.attribution ||
        params.importedAt
    );

    if (hasMetadata) {
      const { data, error } = await supabase
        .from('product_images')
        .insert({
          ...baseRow,
          source_provider: params.sourceProvider || 'upload',
          source_image_id: params.sourceImageId || '',
          source_url: params.sourceUrl || '',
          attribution: params.attribution || '',
          imported_at: params.importedAt || null,
        })
        .select('*')
        .single();

      if (!error) return data as ProductImage;

      // Graceful fallback if migration 002 columns have not been applied in Supabase yet
      const msg = `${error.code || ''} ${error.message || ''}`.toLowerCase();
      if (!msg.includes('column') && !msg.includes('pgrst204') && !msg.includes('42703')) {
        throw error;
      }
    }

    const { data, error } = await supabase
      .from('product_images')
      .insert(baseRow)
      .select('*')
      .single();
    if (error) throw error;
    return data as ProductImage;
  },

  async setPrimaryProductImage(productId: string, imageId: string): Promise<void> {
    assertSupabaseConfigured();
    await supabase.from('product_images').update({ is_primary: false }).eq('product_id', productId);
    const { error } = await supabase
      .from('product_images')
      .update({ is_primary: true })
      .eq('id', imageId);
    if (error) throw error;
  },

  async deleteProductImage(imageId: string): Promise<void> {
    assertSupabaseConfigured();
    const { error } = await supabase.from('product_images').delete().eq('id', imageId);
    if (error) throw error;
  },
};
