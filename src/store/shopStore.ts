import { create } from 'zustand';
import type { DeliverySettings, Offer, ShopSettings } from '../types';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

export const DEFAULT_SHOP_SETTINGS: ShopSettings = {
  id: 'default',
  shop_name: 'NAINA STORE',
  logo_url: '',
  logo_path: '',
  favicon_url: '',
  favicon_path: '',
  tagline: 'Fresh Choices, Every Day.',
  description:
    'Your neighborhood online grocery store offering farm-fresh produce, handpicked grains, cold-pressed oils, aromatic spices, dairy, and everyday essentials.',
  phone: '+91 98765 43210',
  whatsapp_number: '919876543210',
  email: 'hello@nainastore.com',
  address: '12 Market Road, Green Park',
  city: 'Bengaluru',
  state: 'Karnataka',
  postal_code: '560001',
  opening_time: '07:00',
  closing_time: '21:30',
  working_days: 'Monday – Sunday',
  social_links: { instagram: '', facebook: '', twitter: '' },
  colors: {
    primary: '#234B36',
    beige: '#F1E8D5',
    earth: '#A47752',
    softGreen: '#DCE8D9',
    darkText: '#26352B',
  },
  website_title: 'NAINA STORE — Fresh Choices, Every Day.',
  website_description:
    'Shop fresh groceries, grains, spices, oils, dairy, and daily essentials online from NAINA STORE with Cash on Delivery and WhatsApp ordering.',
  footer_text: '© 2026 NAINA STORE. Fresh Choices, Every Day.',
  is_active: true,
  updated_at: new Date().toISOString(),
};

export const DEFAULT_DELIVERY_SETTINGS: DeliverySettings = {
  id: 'default',
  delivery_charge: 30,
  free_delivery_threshold: 500,
  min_order_amount: 100,
  is_delivery_available: true,
  delivery_areas: ['Green Park', 'Market Road', 'Indiranagar', 'Koramangala'],
  estimated_delivery_text: 'Same-day delivery within 60–90 minutes',
  updated_at: new Date().toISOString(),
};

function applyThemeToDocument(settings: ShopSettings) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (settings.colors) {
    root.style.setProperty('--color-primary', settings.colors.primary || '#234B36');
    root.style.setProperty('--color-beige', settings.colors.beige || '#F1E8D5');
    root.style.setProperty('--color-earth', settings.colors.earth || '#A47752');
    root.style.setProperty('--color-soft-green', settings.colors.softGreen || '#DCE8D9');
    root.style.setProperty('--color-dark-text', settings.colors.darkText || '#26352B');
  }
  if (settings.website_title) {
    document.title = settings.website_title;
  } else if (settings.shop_name) {
    document.title = `${settings.shop_name} — ${settings.tagline}`;
  }
  if (settings.favicon_url) {
    let link = document.querySelector("link[rel~='icon']") as HTMLLinkElement | null;
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = settings.favicon_url;
  }
}

interface ShopState {
  settings: ShopSettings;
  deliverySettings: DeliverySettings;
  activeOffers: Offer[];
  loaded: boolean;
  error: string | null;
  fetchStoreConfig: () => Promise<void>;
  setSettings: (settings: ShopSettings) => void;
  setDeliverySettings: (delivery: DeliverySettings) => void;
}

export const useShopStore = create<ShopState>((set) => ({
  settings: DEFAULT_SHOP_SETTINGS,
  deliverySettings: DEFAULT_DELIVERY_SETTINGS,
  activeOffers: [],
  loaded: false,
  error: null,

  fetchStoreConfig: async () => {
    if (!isSupabaseConfigured) {
      applyThemeToDocument(DEFAULT_SHOP_SETTINGS);
      set({ loaded: true });
      return;
    }

    try {
      const [settingsRes, deliveryRes, offersRes] = await Promise.all([
        supabase.from('shop_settings').select('*').eq('is_active', true).limit(1).maybeSingle(),
        supabase.from('delivery_settings').select('*').limit(1).maybeSingle(),
        supabase.from('offers').select('*').eq('is_active', true),
      ]);

      const nextSettings = (settingsRes.data as ShopSettings | null) || DEFAULT_SHOP_SETTINGS;
      const nextDelivery =
        (deliveryRes.data as DeliverySettings | null) || DEFAULT_DELIVERY_SETTINGS;
      const now = new Date();
      const nextOffers = ((offersRes.data as Offer[] | null) || []).filter((o) => {
        return new Date(o.start_date) <= now && new Date(o.end_date) >= now;
      });

      applyThemeToDocument(nextSettings);
      set({
        settings: nextSettings,
        deliverySettings: nextDelivery,
        activeOffers: nextOffers,
        loaded: true,
        error: null,
      });
    } catch (err) {
      applyThemeToDocument(DEFAULT_SHOP_SETTINGS);
      set({
        loaded: true,
        error: err instanceof Error ? err.message : 'Failed to load store settings',
      });
    }
  },

  setSettings: (settings) => {
    applyThemeToDocument(settings);
    set({ settings });
  },

  setDeliverySettings: (deliverySettings) => set({ deliverySettings }),
}));
