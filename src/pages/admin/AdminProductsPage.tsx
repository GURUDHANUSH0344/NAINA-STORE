import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Edit2, Globe, Plus, Search, ShoppingBasket, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { OnlineImageSearchModal } from '../../components/admin/OnlineImageSearchModal';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { StockStatusBadge } from '../../components/common/StatusBadge';
import { productService } from '../../services/productService';
import { categoryService } from '../../services/categoryService';
import { formatINR } from '../../utils/format';
import { getLocalizedCategoryName, getLocalizedProductName, getLocalizedUnit } from '../../utils/localize';
import { useTranslation } from 'react-i18next';
import type { Category, Product } from '../../types';

export const AdminProductsPage: React.FC = () => {
  const { t, i18n } = useTranslation(['admin', 'common']);
  const lang = i18n.language || 'en';
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [imageSearchProduct, setImageSearchProduct] = useState<Product | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const [prodRes, catRes] = await Promise.all([
        productService.getProducts({
          includeUnavailable: true,
          search: search || undefined,
          categoryId: categoryId || undefined,
          pageSize: 100,
        }),
        categoryService.getCategories(true),
      ]);
      setProducts(prodRes.products);
      setCategories(catRes);
    } catch {
      toast.error('Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [categoryId]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    load();
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await productService.deleteProduct(deleteTarget.id);
      toast.success(`Deleted "${deleteTarget.name}"`);
      setDeleteTarget(null);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete product');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AdminLayout
      title={t('admin:products.title')}
      subtitle={t('admin:products.subtitle')}
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <form onSubmit={handleSearch} className="flex flex-wrap items-center gap-2 flex-1">
            <div className="relative flex-1 min-w-52 max-w-sm">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#A47752]" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('admin:products.searchPlaceholder')}
                className="w-full rounded-xl border border-[#234B36]/20 bg-white pl-9 pr-3 py-2 text-sm"
              />
            </div>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="rounded-xl border border-[#234B36]/20 bg-white px-3 py-2 text-sm"
            >
              <option value="">{t('admin:products.allCategories')}</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {getLocalizedCategoryName(c, lang)}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="rounded-xl border border-[#234B36]/20 bg-white px-3.5 py-2 text-sm font-medium text-[#234B36]"
            >
              {t('common:actions.filter')}
            </button>
          </form>

          <Link
            to="/admin/products/add"
            className="inline-flex items-center gap-2 rounded-xl bg-[#234B36] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1a3828]"
          >
            <Plus className="h-4 w-4" />
            {t('admin:products.addProduct')}
          </Link>
        </div>

        {/* Mobile Card View */}
        <div className="md:hidden space-y-3">
          {loading ? (
            <div className="rounded-2xl bg-white p-6 text-center text-sm text-[#26352B]/60">
              {t('common:actions.loading')}
            </div>
          ) : products.length === 0 ? (
            <div className="rounded-2xl bg-white p-8 text-center text-sm text-[#26352B]/60">
              {t('admin:products.noProducts')}
            </div>
          ) : (
            products.map((p) => {
              const img =
                p.images?.find((i) => i.is_primary)?.image_url || p.images?.[0]?.image_url;
              const displayName = getLocalizedProductName(p, lang);
              const displayCat = getLocalizedCategoryName(p.category, lang, '—');
              const displayUnit = getLocalizedUnit(p.unit, lang);
              return (
                <div
                  key={p.id}
                  className="rounded-2xl bg-white border border-[#234B36]/10 p-4 space-y-3 shadow-xs"
                >
                  <div className="flex items-start gap-3">
                    {img ? (
                      <img
                        src={img}
                        alt={displayName}
                        className="h-14 w-14 rounded-xl object-cover bg-[#F1E8D5] shrink-0"
                      />
                    ) : (
                      <div className="h-14 w-14 rounded-xl bg-[#DCE8D9] text-[#234B36] flex items-center justify-center shrink-0">
                        <ShoppingBasket className="h-6 w-6" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-semibold text-sm text-[#26352B]">{displayName}</p>
                        <StockStatusBadge
                          stock={p.stock_quantity}
                          threshold={p.low_stock_threshold}
                          isAvailable={p.is_available}
                        />
                      </div>
                      <p className="text-xs text-[#A47752]">{displayCat}</p>
                      <p className="text-sm font-bold text-[#234B36] mt-1">
                        {formatINR(p.price)} / {displayUnit} · {p.stock_quantity} {displayUnit}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-gray-100">
                    <button
                      type="button"
                      onClick={() => setImageSearchProduct(p)}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#A47752]/35 px-3 py-2 text-xs font-medium text-[#234B36] hover:bg-[#F1E8D5]"
                    >
                      <Globe className="h-3.5 w-3.5 text-[#A47752]" />
                      {t('admin:products.searchOnline')}
                    </button>
                    <Link
                      to={`/admin/products/edit/${p.id}`}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#234B36]/20 px-3 py-2 text-xs font-medium text-[#234B36] hover:bg-[#F1E8D5]"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                      {t('common:actions.edit')}
                    </Link>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(p)}
                      className="inline-flex items-center gap-1 rounded-xl border border-red-200 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      {t('common:actions.delete')}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Tablet & Desktop Table */}
        <div className="hidden md:block rounded-2xl bg-white border border-[#234B36]/10 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F1E8D5]/60 text-xs uppercase text-[#26352B]/70">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-[#26352B]/60">
                      Loading products...
                    </td>
                  </tr>
                ) : products.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-[#26352B]/60">
                      No products found. Click "Add Product" to create your first item.
                    </td>
                  </tr>
                ) : (
                  products.map((p) => {
                    const img =
                      p.images?.find((i) => i.is_primary)?.image_url || p.images?.[0]?.image_url;
                    return (
                      <tr key={p.id} className="hover:bg-[#F1E8D5]/20">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            {img ? (
                              <img
                                src={img}
                                alt={p.name}
                                className="h-11 w-11 rounded-xl object-cover bg-[#F1E8D5]"
                              />
                            ) : (
                              <div className="h-11 w-11 rounded-xl bg-[#DCE8D9] text-[#234B36] flex items-center justify-center">
                                <ShoppingBasket className="h-5 w-5" />
                              </div>
                            )}
                            <div>
                              <p className="font-semibold text-[#26352B]">{p.name}</p>
                              <p className="text-xs text-[#26352B]/55 font-mono">{p.slug}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs text-[#A47752] font-medium">
                          {p.category?.name || '—'}
                        </td>
                        <td className="px-4 py-3 font-semibold text-[#234B36]">
                          {formatINR(p.price)} / {p.unit}
                        </td>
                        <td className="px-4 py-3">
                          {p.stock_quantity} {p.unit}
                        </td>
                        <td className="px-4 py-3">
                          <StockStatusBadge
                            stock={p.stock_quantity}
                            threshold={p.low_stock_threshold}
                            isAvailable={p.is_available}
                          />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setImageSearchProduct(p)}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#A47752]/35 px-2.5 py-1.5 text-xs font-medium text-[#234B36] hover:bg-[#F1E8D5]"
                              title={t('admin:products.searchOnline')}
                            >
                              <Globe className="h-3.5 w-3.5 text-[#A47752]" />
                              {t('admin:products.searchOnline')}
                            </button>
                            <Link
                              to={`/admin/products/edit/${p.id}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#234B36]/20 px-2.5 py-1.5 text-xs font-medium text-[#234B36] hover:bg-[#F1E8D5]"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                              {t('common:actions.edit')}
                            </Link>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(p)}
                              className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Product?"
        description={
          deleteTarget
            ? `Delete "${deleteTarget.name}" permanently? Historical order snapshots will remain intact.`
            : ''
        }
        confirmLabel="Delete Product"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      {imageSearchProduct && (
        <OnlineImageSearchModal
          open={Boolean(imageSearchProduct)}
          onClose={() => setImageSearchProduct(null)}
          initialQuery={imageSearchProduct.name}
          categorySlug={imageSearchProduct.category?.slug || 'general'}
          onImported={async (res) => {
            await productService.addProductImage({
              productId: imageSearchProduct.id,
              imageUrl: res.publicUrl,
              storagePath: res.storagePath,
              isPrimary:
                res.setAsPrimary ||
                !imageSearchProduct.images ||
                imageSearchProduct.images.length === 0,
              displayOrder: (imageSearchProduct.images?.length || 0) + 1,
              sourceProvider: res.sourceProvider,
              sourceImageId: res.sourceImageId,
              sourceUrl: res.sourceUrl,
              attribution: res.attribution,
              importedAt: res.importedAt,
            });
            await load();
          }}
        />
      )}
    </AdminLayout>
  );
};
