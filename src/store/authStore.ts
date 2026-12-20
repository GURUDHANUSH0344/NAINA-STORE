import { create } from 'zustand';
import type { Session, User } from '@supabase/supabase-js';
import type { Profile } from '../types';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

interface AuthState {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  initialized: boolean;
  initialize: () => Promise<void>;
  refreshProfile: () => Promise<Profile | null>;
  signOut: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  session: null,
  profile: null,
  loading: true,
  initialized: false,

  initialize: async () => {
    if (get().initialized) return;
    if (!isSupabaseConfigured) {
      set({ loading: false, initialized: true });
      return;
    }

    set({ loading: true });
    try {
      const { data } = await supabase.auth.getSession();
      const session = data.session ?? null;
      const user = session?.user ?? null;
      let profile: Profile | null = null;

      if (user) {
        const { data: prof } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .maybeSingle();
        profile = (prof as Profile | null) ?? null;
      }

      set({ session, user, profile, loading: false, initialized: true });

      supabase.auth.onAuthStateChange(async (_event, nextSession) => {
        const nextUser = nextSession?.user ?? null;
        let nextProfile: Profile | null = null;
        if (nextUser) {
          const { data: prof } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', nextUser.id)
            .maybeSingle();
          nextProfile = (prof as Profile | null) ?? null;
        }
        set({
          session: nextSession,
          user: nextUser,
          profile: nextProfile,
          loading: false,
        });
      });
    } catch {
      set({ loading: false, initialized: true });
    }
  },

  refreshProfile: async () => {
    const user = get().user;
    if (!user || !isSupabaseConfigured) return null;
    const { data } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle();
    const profile = (data as Profile | null) ?? null;
    set({ profile });
    return profile;
  },

  signOut: async () => {
    if (isSupabaseConfigured) {
      await supabase.auth.signOut();
    }
    set({ user: null, session: null, profile: null });
  },
}));
