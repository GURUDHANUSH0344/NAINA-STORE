import React, { useEffect, useState } from 'react';
import { CustomerLayout } from '../../components/layout/CustomerLayout';
import { CategoryCard } from '../../components/categories/CategoryCard';
import { SupabaseNotice } from '../../components/common/SupabaseNotice';
import { categoryService } from '../../services/categoryService';
import { isSupabaseConfigured } from '../../lib/supabase';
import type { Category } from '../../types';

export const CategoriesPage: React.FC = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(isSupabaseConfigured);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    categoryService
      .getCategories(false)
      .then(setCategories)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <CustomerLayout>
      <div className="mx-auto max-w-7xl px-4 py-10 space-y-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#234B36]">Grocery Categories</h1>
          <p className="text-sm text-[#26352B]/70 mt-1">
            Browse all active departments and explore available daily essentials.
          </p>
        </div>

        <SupabaseNotice />

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {Array.from({ length: 10 }).map((_, idx) => (
              <div key={idx} className="h-40 rounded-2xl bg-white animate-pulse border border-gray-100" />
            ))}
          </div>
        ) : categories.length === 0 ? (
          <div className="rounded-2xl bg-white p-10 text-center text-sm text-[#26352B]/65 border border-[#234B36]/10">
            No active categories found yet.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {categories.map((cat) => (
              <CategoryCard key={cat.id} category={cat} />
            ))}
          </div>
        )}
      </div>
    </CustomerLayout>
  );
};
