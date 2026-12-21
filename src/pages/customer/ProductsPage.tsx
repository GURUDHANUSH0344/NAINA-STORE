import React, { useCallback, useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { AlertCircle, RefreshCw, Search, ShoppingBasket } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CustomerLayout } from '../../components/layout/CustomerLayout';
import { ProductCard } from '../../components/products/ProductCard';
import { ProductCardSkeleton } from '../../components/common/Skeletons';
import { SupabaseNotice } from '../../components/common/SupabaseNotice';
import { categoryService } from '../../services/categoryService';
import { productService, type ProductQueryOptions } from '../../services/productService';
import { isSupabaseConfigured } from '../../lib/supabase';
import { getLocalizedCategoryName, getLocalizedField } from '../../utils/localize';
import type { Category, Product } from '../../types';

const PAGE_SIZE = 16;

export const ProductsPage: React.FC = () => {
  const { t, i18n } = useTranslation(['customer', 'common']);
  const lang = i18n.language || 'en';
  const { slug } = useParams<{ slug?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();

  const [categories, setCategories] = useState<Category[]>([]);
  const [activeCategory, setActiveCategory] = useState<Category | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [selectedCatId, setSelectedCatId] = useState('');
  const [sortBy, setSortBy] = useState<ProductQueryOptions['sortBy']>('newest');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [page, setPage] = useState(1);

  useEffect(() => {
    setSearch(searchParams.get('q') || '');
  }, [searchParams]);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    categoryService
      .getCategories(false)
      .then((cats) => {
        setCategories(cats);
        if (slug) {
          const found = cats.find((c) => c.slug === slug) || null;
          setActiveCategory(found);
          setSelectedCatId(found?.id || '');
        } else {
          setActiveCategory(null);
          setSelectedCatId('');
        }
      })
      .catch((err) => {
        setLoadError(
          err instanceof Error ? err.message : 'Unable to load categories from Supabase.'
        );
      });
  }, [slug]);

  const fetchProducts = useCallback(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError(null);
    productService
      .getProducts({
        categoryId: selectedCatId || undefined,
        search: search || undefined,
        inStockOnly,
        sortBy,
        page,
        pageSize: PAGE_SIZE,
      })
      .then((res) => {
        setProducts(res.products);
        setTotal(res.total);
      })
      .catch((err) => {
        setLoadError(
          err instanceof Error ? err.message : 'Failed to connect to Supabase product catalog.'
        );
      })
      .finally(() => setLoading(false));
  }, [selectedCatId, search, inStockOnly, sortBy, page]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <CustomerLayout>
      <div className="mx-auto max-w-7xl px-4 py-8 space-y-6">
        <div className="space-y-1">
          <h1 className="font-display fluid-page-title font-bold text-[#234B36]">
            {activeCategory
              ? getLocalizedCategoryName(activeCategory, lang)
              : search
              ? t('customer:products.searchResultsTitle', { query: search })
              : t('customer:products.allTitle')}
          </h1>
          <p className="text-sm text-[#26352B]/70">
            {(activeCategory &&
              getLocalizedField(activeCategory.description, activeCategory.description_ta, lang)) ||
              t('customer:products.allSubtitle')}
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
              onClick={fetchProducts}
              className="inline-flex items-center gap-1.5 rounded-xl bg-red-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-800"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {t('common:actions.retry')}
            </button>
          </div>
        )}

        {/* Filters & Sorting */}
        <div className="rounded-2xl bg-white p-4 border border-[#234B36]/10 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-center">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#A47752]" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
                if (e.target.value) {
                  setSearchParams({ q: e.target.value });
                } else {
                  setSearchParams({});
                }
              }}
              placeholder={t('customer:products.searchPlaceholder')}
              className="w-full rounded-xl border border-[#234B36]/20 pl-9 pr-3 py-2 text-sm focus:border-[#234B36] focus:outline-none"
            />
          </div>

          <select
            value={selectedCatId}
            onChange={(e) => {
              setSelectedCatId(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-[#234B36]/20 px-3 py-2 text-sm bg-white"
          >
            <option value="">{t('customer:products.allCategories')}</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {getLocalizedCategoryName(c, lang)}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as ProductQueryOptions['sortBy'])}
            className="rounded-xl border border-[#234B36]/20 px-3 py-2 text-sm bg-white"
          >
            <option value="newest">{t('customer:products.sortNewest')}</option>
            <option value="price_asc">{t('customer:products.sortPriceAsc')}</option>
            <option value="price_desc">{t('customer:products.sortPriceDesc')}</option>
            <option value="name_asc">{t('customer:products.sortNameAsc')}</option>
            <option value="name_desc">{t('customer:products.sortNameDesc')}</option>
          </select>

          <label className="flex items-center gap-2 text-sm font-medium text-[#26352B] px-2 cursor-pointer">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => {
                setInStockOnly(e.target.checked);
                setPage(1);
              }}
              className="h-4 w-4 accent-[#234B36]"
            />
            {t('customer:products.inStockOnly')}
          </label>
        </div>

        {/* Product Grid */}
        {loading ? (
          <div className="grid grid-cols-1 min-[360px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
            {Array.from({ length: 8 }).map((_, idx) => (
              <ProductCardSkeleton key={idx} />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="rounded-2xl bg-white p-12 text-center border border-[#234B36]/10 space-y-2">
            <ShoppingBasket className="h-10 w-10 mx-auto text-[#A47752]/50" />
            <h3 className="font-display text-lg font-semibold text-[#234B36]">
              {t('customer:products.noMatchingProducts')}
            </h3>
            <p className="text-sm text-[#26352B]/65">
              {t('customer:products.noProductsHint')}
            </p>
          </div>
        ) : (
          <>
            <div
              className={`grid gap-3 sm:gap-5 ${
                products.length === 1
                  ? 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4'
                  : 'grid-cols-1 min-[360px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4'
              }`}
            >
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 pt-4">
                <button
                  type="button"
                  disabled={page === 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="rounded-xl border border-[#234B36]/20 bg-white px-4 py-2 text-xs font-semibold disabled:opacity-40"
                >
                  {t('customer:products.previous')}
                </button>
                <span className="text-xs font-medium text-[#26352B]">
                  {t('customer:products.pageOf', { page, totalPages })}
                </span>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="rounded-xl border border-[#234B36]/20 bg-white px-4 py-2 text-xs font-semibold disabled:opacity-40"
                >
                  {t('customer:products.next')}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </CustomerLayout>
  );
};
