import { assertSupabaseConfigured, supabase } from '../lib/supabase';
import type { Profile } from '../types';

export const authService = {
  /**
   * Verifies the admin password via the server-side `admin-login` Supabase Edge Function
   * (where ADMIN_EMAIL is stored purely server-side), or falls back to internal
   * VITE_ADMIN_EMAIL + Supabase Auth if the Edge Function is not deployed.
   * Never exposes an email field in the UI and never hardcodes a password.
   */
  async signInAdminWithPasswordOnly(password: string) {
    assertSupabaseConfigured();

    let sessionTokens: { access_token: string; refresh_token: string } | null = null;
    let edgeFunctionFailedWithConfig = false;

    try {
      const { data, error } = await supabase.functions.invoke('admin-login', {
        body: { password },
      });

      if (!error && data?.session?.access_token && data?.session?.refresh_token) {
        sessionTokens = data.session;
      } else if (error) {
        // Check if Edge Function returned 401/403 (explicit invalid password) vs not deployed (404/network)
        const status = (error as { context?: { status?: number } })?.context?.status;
        if (status === 401 || status === 403) {
          throw new Error('Invalid administrator password.');
        }
        edgeFunctionFailedWithConfig = true;
      }
    } catch (err) {
      if (err instanceof Error && err.message === 'Invalid administrator password.') {
        throw err;
      }
      edgeFunctionFailedWithConfig = true;
    }

    if (sessionTokens) {
      const { data: sessData, error: sessErr } = await supabase.auth.setSession({
        access_token: sessionTokens.access_token,
        refresh_token: sessionTokens.refresh_token,
      });
      if (sessErr || !sessData.user) {
        throw new Error('Unable to establish authenticated administrator session.');
      }

      const { data: profile, error: profErr } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', sessData.user.id)
        .maybeSingle();

      if (profErr) throw profErr;
      const typed = profile as Profile | null;
      if (!typed || typed.role !== 'admin' || !typed.is_active) {
        await supabase.auth.signOut();
        throw new Error('Access denied: administrator privileges required.');
      }
      return { user: sessData.user, session: sessData.session, profile: typed };
    }

    // Internal email fallback via environment configuration (never shown in UI)
    const internalAdminEmail = (import.meta.env.VITE_ADMIN_EMAIL as string | undefined)?.trim();
    if (!internalAdminEmail || edgeFunctionFailedWithConfig === false) {
      throw new Error(
        'Admin authentication is not configured. Deploy the admin-login Edge Function with ADMIN_EMAIL or set VITE_ADMIN_EMAIL in .env.'
      );
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: internalAdminEmail,
      password,
    });
    if (error || !data.user) {
      throw new Error('Invalid administrator password.');
    }

    const { data: profile, error: profErr } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .maybeSingle();

    if (profErr) throw profErr;
    const typed = profile as Profile | null;
    if (!typed || typed.role !== 'admin' || !typed.is_active) {
      await supabase.auth.signOut();
      throw new Error('Access denied: administrator privileges required.');
    }
    return { user: data.user, session: data.session, profile: typed };
  },

  async updatePassword(newPassword: string) {
    assertSupabaseConfigured();
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw error;
  },
};
