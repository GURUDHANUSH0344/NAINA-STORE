import { assertSupabaseConfigured, supabase } from '../lib/supabase';
import type { Offer } from '../types';

export const offerService = {
  async getOffers(includeInactive = false): Promise<Offer[]> {
    assertSupabaseConfigured();
    let query = supabase.from('offers').select('*').order('created_at', { ascending: false });
    if (!includeInactive) {
      query = query.eq('is_active', true);
    }
    const { data, error } = await query;
    if (error) throw error;
    return ((data as Offer[]) || []).map((o) => ({
      ...o,
      discount_value: Number(o.discount_value),
      min_order_amount: Number(o.min_order_amount),
    }));
  },

  async saveOffer(
    offer: Omit<Offer, 'id' | 'created_at' | 'updated_at'> & { id?: string }
  ): Promise<Offer> {
    assertSupabaseConfigured();
    if (offer.id) {
      const { data, error } = await supabase
        .from('offers')
        .update(offer)
        .eq('id', offer.id)
        .select('*')
        .single();
      if (error) throw error;
      return data as Offer;
    }
    const { data, error } = await supabase.from('offers').insert(offer).select('*').single();
    if (error) throw error;
    return data as Offer;
  },

  async deleteOffer(id: string): Promise<void> {
    assertSupabaseConfigured();
    const { error } = await supabase.from('offers').delete().eq('id', id);
    if (error) throw error;
  },
};
