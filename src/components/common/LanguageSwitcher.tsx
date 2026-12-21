import React from 'react';
import { Globe } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  changeAppLanguage,
  SUPPORTED_LANGUAGES,
  type AppLanguageCode,
} from '../../i18n';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';

interface LanguageSwitcherProps {
  variant?: 'header' | 'drawer' | 'admin';
  className?: string;
}

export const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({
  variant = 'header',
  className = '',
}) => {
  const { i18n, t } = useTranslation('common');
  const currentCode: AppLanguageCode = i18n.language?.startsWith('ta') ? 'ta' : 'en';

  const handleChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const nextCode = (e.target.value === 'ta' ? 'ta' : 'en') as AppLanguageCode;
    await changeAppLanguage(nextCode);

    // Sync language preference on authenticated user metadata when signed in
    if (isSupabaseConfigured) {
      supabase.auth
        .getSession()
        .then(({ data }) => {
          if (data.session?.user) {
            return supabase.auth.updateUser({
              data: { preferred_language: nextCode },
            });
          }
          return null;
        })
        .catch(() => {});
    }
  };

  if (variant === 'drawer') {
    return (
      <div
        className={`flex items-center justify-between gap-2 rounded-xl border border-[#234B36]/15 bg-[#F1E8D5]/40 px-3.5 py-2.5 ${className}`}
      >
        <div className="flex items-center gap-2 text-xs font-semibold text-[#234B36]">
          <Globe className="h-4 w-4 text-[#A47752]" />
          <span>{t('language.label')}</span>
        </div>
        <select
          aria-label={t('language.label')}
          value={currentCode}
          onChange={handleChange}
          className="rounded-lg border border-[#234B36]/20 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#234B36] focus:outline-none focus:border-[#234B36]"
        >
          {SUPPORTED_LANGUAGES.map((lang) => (
            <option key={lang.code} value={lang.code}>
              {lang.nativeName}
            </option>
          ))}
        </select>
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center gap-1.5 shrink-0 ${className}`}>
      <Globe className="h-3.5 w-3.5 text-[#A47752] shrink-0 hidden sm:block" aria-hidden="true" />
      <select
        aria-label={t('language.label')}
        value={currentCode}
        onChange={handleChange}
        className={`rounded-xl border border-[#234B36]/20 bg-[#F1E8D5]/50 font-semibold text-[#234B36] hover:bg-[#F1E8D5] focus:border-[#234B36] focus:outline-none transition cursor-pointer ${
          variant === 'admin'
            ? 'px-2.5 py-1.5 text-xs'
            : 'px-2 sm:px-2.5 py-1.5 sm:py-2 text-xs min-h-[36px] sm:min-h-[38px]'
        }`}
      >
        {SUPPORTED_LANGUAGES.map((lang) => (
          <option key={lang.code} value={lang.code}>
            {lang.nativeName}
          </option>
        ))}
      </select>
    </div>
  );
};
