import { assertSupabaseConfigured, supabase } from '../lib/supabase';
import type { Banner, DeliverySettings, HomepageSection, ShopSettings } from '../types';

async function logAdminAction(
  action: string,
  entityType: string,
  entityId: string,
  details: Record<string, unknown> = {}
) {
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return;
  await supabase.from('admin_activity_logs').insert({
    admin_id: userData.user.id,
    admin_email: userData.user.email || '',
    action,
    entity_type: entityType,
    entity_id: entityId,
    details,
  });
}

export const shopSettingsService = {
  async getSettings(): Promise<ShopSettings | null> {
    assertSupabaseConfigured();
    const { data, error } = await supabase
      .from('shop_settings')
      .select('*')
      .limit(1)
      .maybeSingle();
    if (error) throw error;
    return data as ShopSettings | null;
  },

  async updateSettings(id: string, updates: Partial<ShopSettings>): Promise<ShopSettings> {
    assertSupabaseConfigured();
    if (id === 'default') {
      const { data: existing } = await supabase
        .from('shop_settings')
        .select('id')
        .limit(1)
        .maybeSingle();
      if (existing?.id) {
        id = existing.id;
      } else {
        const { data: created, error: insertErr } = await supabase
          .from('shop_settings')
          .insert({ ...updates, is_active: true })
          .select('*')
          .single();
        if (insertErr) throw insertErr;
        await logAdminAction('shop_settings_created', 'shop_settings', created.id);
        return created as ShopSettings;
      }
    }

    const { data, error } = await supabase
      .from('shop_settings')
      .update(updates)
      .eq('id', id)
      .select('*')
      .single();
    if (error) throw error;
    await logAdminAction('shop_settings_updated', 'shop_settings', id, {
      shop_name: updates.shop_name,
    });
    return data as ShopSettings;
  },

  async getDeliverySettings(): Promise<DeliverySettings | null> {
    assertSupabaseConfigured();
    const { data, error } = await supabase
      .from('delivery_settings')
      .select('*')
      .limit(1)
      .maybeSingle();
    if (error) throw error;
    return data as DeliverySettings | null;
  },

  async updateDeliverySettings(
    id: string,
    updates: Partial<DeliverySettings>
  ): Promise<DeliverySettings> {
    assertSupabaseConfigured();
    if (id === 'default') {
      const { data: existing } = await supabase
        .from('delivery_settings')
        .select('id')
        .limit(1)
        .maybeSingle();
      if (existing?.id) {
        id = existing.id;
      } else {
        const { data: created, error: insertErr } = await supabase
          .from('delivery_settings')
          .insert(updates)
          .select('*')
          .single();
        if (insertErr) throw insertErr;
        return created as DeliverySettings;
      }
    }
    const { data, error } = await supabase
      .from('delivery_settings')
      .update(updates)
      .eq('id', id)
      .select('*')
      .single();
    if (error) throw error;
    await logAdminAction('delivery_settings_updated', 'delivery_settings', id, updates);
    return data as DeliverySettings;
  },

  async getHomepageSections(includeDisabled = false): Promise<HomepageSection[]> {
    assertSupabaseConfigured();
    let query = supabase
      .from('homepage_sections')
      .select('*')
      .order('display_order', { ascending: true });
    if (!includeDisabled) {
      query = query.eq('is_enabled', true);
    }
    const { data, error } = await query;
    if (error) throw error;
    return (data as HomepageSection[]) || [];
  },

  async upsertHomepageSection(
    section: Partial<HomepageSection> & {
      section_key: string;
      title: string;
      section_type: HomepageSection['section_type'];
    }
  ): Promise<HomepageSection> {
    assertSupabaseConfigured();
    if (section.id) {
      const { data, error } = await supabase
        .from('homepage_sections')
        .update(section)
        .eq('id', section.id)
        .select('*')
        .single();
      if (error) throw error;
      await logAdminAction('homepage_section_updated', 'homepage_section', data.id);
      return data as HomepageSection;
    }
    const { data, error } = await supabase
      .from('homepage_sections')
      .insert(section)
      .select('*')
      .single();
    if (error) throw error;
    await logAdminAction('homepage_section_created', 'homepage_section', data.id);
    return data as HomepageSection;
  },

  async deleteHomepageSection(id: string): Promise<void> {
    assertSupabaseConfigured();
    const { error } = await supabase.from('homepage_sections').delete().eq('id', id);
    if (error) throw error;
    await logAdminAction('homepage_section_deleted', 'homepage_section', id);
  },

  async getBanners(includeInactive = false): Promise<Banner[]> {
    assertSupabaseConfigured();
    let query = supabase.from('banners').select('*').order('display_order', { ascending: true });
    if (!includeInactive) query = query.eq('is_active', true);
    const { data, error } = await query;
    if (error) throw error;
    return (data as Banner[]) || [];
  },

  async saveBanner(banner: Partial<Banner> & { title: string }): Promise<Banner> {
    assertSupabaseConfigured();
    if (banner.id) {
      const { data, error } = await supabase
        .from('banners')
        .update(banner)
        .eq('id', banner.id)
        .select('*')
        .single();
      if (error) throw error;
      await logAdminAction('banner_updated', 'banner', data.id);
      return data as Banner;
    }
    const { data, error } = await supabase.from('banners').insert(banner).select('*').single();
    if (error) throw error;
    await logAdminAction('banner_created', 'banner', data.id);
    return data as Banner;
  },

  async deleteBanner(id: string): Promise<void> {
    assertSupabaseConfigured();
    const { error } = await supabase.from('banners').delete().eq('id', id);
    if (error) throw error;
    await logAdminAction('banner_deleted', 'banner', id);
  },
};
