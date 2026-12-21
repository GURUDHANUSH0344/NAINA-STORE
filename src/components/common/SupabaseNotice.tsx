import React from 'react';
import { AlertTriangle, Database } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { isSupabaseConfigured } from '../../lib/supabase';

export const SupabaseNotice: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { t } = useTranslation('common');
  if (isSupabaseConfigured) return null;

  if (compact) {
    return (
      <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 flex items-start gap-3">
        <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
        <div>
          <span className="font-semibold">{t('supabaseNotice.compactTitle')}</span> Add{' '}
          <code className="rounded bg-amber-100 px-1.5 py-0.5 text-xs">VITE_SUPABASE_URL</code> and{' '}
          <code className="rounded bg-amber-100 px-1.5 py-0.5 text-xs">
            VITE_SUPABASE_ANON_KEY
          </code>{' '}
          to <code className="rounded bg-amber-100 px-1.5 py-0.5 text-xs">.env</code> and run the
          SQL migrations in <code className="rounded bg-amber-100 px-1.5 py-0.5 text-xs">supabase/</code>.
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl my-6 rounded-2xl border border-[#A47752]/30 bg-[#F1E8D5] p-6 text-[#26352B] shadow-sm">
      <div className="flex items-start gap-4">
        <div className="rounded-xl bg-[#234B36] p-3 text-white shrink-0">
          <Database className="h-6 w-6" />
        </div>
        <div className="space-y-2 text-sm">
          <h3 className="font-display text-lg font-semibold text-[#234B36]">
            {t('supabaseNotice.title')}
          </h3>
          <p className="text-[#26352B]/80 leading-relaxed">
            The frontend is ready, and no fake product catalog is hardcoded. To enable live
            products, categories, admin authentication, image uploads, orders, and messaging:
          </p>
          <ol className="list-decimal pl-5 space-y-1 text-[#26352B]/90">
            <li>
              Add <code className="font-mono">VITE_SUPABASE_URL</code> and{' '}
              <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> to <code className="font-mono">.env</code>{' '}
              (locally) or in <strong>Vercel → Project Settings → Environment Variables</strong> and
              redeploy.
            </li>
            <li>
              Run <code className="font-mono">supabase/migrations/001_initial_schema.sql</code> and{' '}
              <code className="font-mono">supabase/seed.sql</code> in the Supabase SQL Editor.
            </li>
            <li>
              Create your admin user in Supabase Auth and set{' '}
              <code className="font-mono">role = 'admin'</code> in <code className="font-mono">public.profiles</code>.
            </li>
          </ol>
        </div>
      </div>
    </div>
  );
};
