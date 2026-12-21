import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CustomerLayout } from '../../components/layout/CustomerLayout';
import { CategoryCard } from '../../components/categories/CategoryCard';
import { SupabaseNotice } from '../../components/common/SupabaseNotice';
import { categoryService } from '../../services/categoryService';
import { isSupabaseConfigured } from '../../lib/supabase';
import type { Category } from '../../types';

export const CategoriesPage: React.FC = () => {
  const { t } = useTranslation(['customer', 'common']);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [loadError, setLoadError] = useState<string | null>(null);

  const fetchCategories = useCallback(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError(null);
    categoryService
      .getCategories(false)
      .then(setCategories)
      .catch((err) => {
        setLoadError(
          err instanceof Error ? err.message : t('customer:categories.loadError')
        );
      })
      .finally(() => setLoading(false));
  }, [t]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  return (
    <CustomerLayout>
      <div className="mx-auto max-w-7xl px-4 py-10 space-y-6">
        <div>
          <h1 className="font-display fluid-page-title font-bold text-[#234B36]">
            {t('customer:categories.title')}
          </h1>
          <p className="text-sm text-[#26352B]/70 mt-1">
            {t('customer:categories.subtitle')}
          </p>
        </div>

        <SupabaseNotice />

        {loadError && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />
              <span>{loadError}</span>
            </div>
            <button
              type="button"
              onClick={fetchCategories}
              className="inline-flex items-center gap-1.5 rounded-xl bg-red-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-800"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {t('common:actions.retry')}
            </button>
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
            {Array.from({ length: 10 }).map((_, idx) => (
              <div
                key={idx}
                className="h-40 rounded-2xl bg-white animate-pulse border border-gray-100"
              />
            ))}
          </div>
        ) : categories.length === 0 ? (
          <div className="rounded-2xl bg-white p-10 text-center text-sm text-[#26352B]/65 border border-[#234B36]/10">
            {t('customer:categories.noCategories')}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
            {categories.map((cat) => (
              <CategoryCard key={cat.id} category={cat} />
            ))}
          </div>
        )}
      </div>
    </CustomerLayout>
  );
};
