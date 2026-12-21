import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Minus, Plus, ShoppingBag, ShoppingBasket } from 'lucide-react';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { CustomerLayout } from '../../components/layout/CustomerLayout';
import { ProductCard } from '../../components/products/ProductCard';
import { StockStatusBadge } from '../../components/common/StatusBadge';
import { productService } from '../../services/productService';
import { useCartStore } from '../../store/cartStore';
import { useShopStore } from '../../store/shopStore';
import { formatINR } from '../../utils/format';
import {
  getLocalizedCategoryName,
  getLocalizedProductDescription,
  getLocalizedProductName,
  getLocalizedUnit,
} from '../../utils/localize';
import type { Product } from '../../types';

export const ProductDetailPage: React.FC = () => {
  const { t, i18n } = useTranslation(['customer', 'common']);
  const lang = i18n.language || 'en';
  const { settings } = useShopStore();
  const { slug } = useParams<{ slug: string }>();
  const addItem = useCartStore((s) => s.addItem);

  const [product, setProduct] = useState<Product | null>(null);
  const [similar, setSimilar] = useState<Product[]>([]);
  const [activeImage, setActiveImage] = useState('');
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setQty(1);
    productService
      .getProductBySlug(slug)
      .then(async (prod) => {
        setProduct(prod);
        if (prod) {
          const primary =
            prod.images?.find((i) => i.is_primary)?.image_url ||
            prod.images?.[0]?.image_url ||
            '';
          setActiveImage(primary);
          const simRes = await productService.getProducts({
            categoryId: prod.category_id,
            pageSize: 5,
          });
          setSimilar(simRes.products.filter((p) => p.id !== prod.id).slice(0, 4));
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [slug]);

  const displayName = getLocalizedProductName(product, lang);
  const displayDesc = getLocalizedProductDescription(product, lang);
  const displayCategory = getLocalizedCategoryName(
    product?.category,
    lang,
    t('customer:products.freshGrocery')
  );
  const displayUnit = product ? getLocalizedUnit(product.unit, lang) : '';

  const handleAddToCart = () => {
    if (!product) return;
    const res = addItem(product, qty);
    if (!res.ok) {
      toast.error(res.message || t('common:notifications.unableToAdd'));
    } else {
      toast.success(t('common:notifications.addedToCart', { name: displayName }));
    }
  };

  return (
    <CustomerLayout>
      <div className="mx-auto max-w-7xl px-4 py-8 space-y-12">
        <Link
          to="/products"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#234B36] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          {t('customer:sections.viewAllProducts')}
        </Link>

        {loading ? (
          <div className="rounded-3xl bg-white p-12 text-center text-sm text-[#26352B]/65">
            {t('common:actions.loading')}
          </div>
        ) : !product ? (
          <div className="rounded-3xl bg-white p-12 text-center space-y-3">
            <h2 className="font-display text-2xl font-bold text-[#234B36]">
              {t('customer:productDetail.notFound')}
            </h2>
            <Link to="/products" className="text-sm font-semibold text-[#A47752] hover:underline">
              {t('customer:productDetail.browseAll')}
            </Link>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 bg-white rounded-3xl p-6 sm:p-8 border border-[#234B36]/10 shadow-xs">
              {/* Gallery */}
              <div className="space-y-3">
                <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-[#F1E8D5]/40 flex items-center justify-center">
                  {activeImage ? (
                    <img
                      src={activeImage}
                      alt={displayName}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="text-center text-[#A47752]/60">
                      <ShoppingBasket className="h-14 w-14 mx-auto mb-2" />
                      <span className="text-xs">{t('customer:products.freshGrocery')}</span>
                    </div>
                  )}
                </div>

                {product.images && product.images.length > 1 && (
                  <div className="flex gap-2.5 overflow-x-auto pb-1">
                    {product.images.map((img) => (
                      <button
                        key={img.id}
                        type="button"
                        onClick={() => setActiveImage(img.image_url)}
                        className={`h-16 w-16 rounded-xl overflow-hidden border-2 shrink-0 ${
                          activeImage === img.image_url
                            ? 'border-[#234B36]'
                            : 'border-transparent opacity-70 hover:opacity-100'
                        }`}
                      >
                        <img
                          src={img.image_url}
                          alt={displayName}
                          className="h-full w-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Info */}
              <div className="flex flex-col justify-between space-y-6">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      to={`/category/${product.category?.slug || ''}`}
                      className="text-xs font-semibold uppercase tracking-wider text-[#A47752] hover:underline"
                    >
                      {displayCategory}
                    </Link>
                    <StockStatusBadge
                      stock={product.stock_quantity}
                      threshold={product.low_stock_threshold}
                      isAvailable={product.is_available}
                    />
                  </div>

                  <h1 className="font-display text-3xl font-bold text-[#234B36]">
                    {displayName}
                  </h1>

                  <div className="flex items-baseline gap-2 pt-1">
                    <span className="text-3xl font-bold text-[#234B36]">
                      {formatINR(product.price)}
                    </span>
                    <span className="text-sm text-[#26352B]/65">
                      {t('customer:productDetail.per')} {displayUnit}
                    </span>
                  </div>

                  <p className="text-sm text-[#26352B]/80 leading-relaxed pt-2">
                    {displayDesc ||
                      t('customer:productDetail.defaultDescription', { shopName: settings.shop_name })}
                  </p>
                </div>

                <div className="space-y-4 pt-4 border-t border-gray-100">
                  <div className="flex items-center gap-4">
                    <span className="text-sm font-medium text-[#26352B]">
                      {t('customer:productDetail.quantity')}:
                    </span>
                    <div className="inline-flex items-center rounded-xl border border-[#234B36]/25 bg-[#F1E8D5]/40">
                      <button
                        type="button"
                        onClick={() => setQty((q) => Math.max(1, q - 1))}
                        className="p-2.5 text-[#234B36] hover:bg-white rounded-l-xl"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="px-4 text-sm font-bold text-[#234B36]">
                        {qty} {displayUnit}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setQty((q) => Math.min(product.stock_quantity || 1, q + 1))
                        }
                        className="p-2.5 text-[#234B36] hover:bg-white rounded-r-xl"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!product.is_available || product.stock_quantity <= 0}
                    onClick={handleAddToCart}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--color-primary)] py-3.5 text-sm font-bold text-white hover:opacity-95 transition disabled:bg-gray-300 disabled:text-gray-600"
                  >
                    <ShoppingBag className="h-5 w-5" />
                    {!product.is_available || product.stock_quantity <= 0
                      ? t('customer:productDetail.unavailableBanner')
                      : `${t('common:actions.addToCart')} · ${formatINR(product.price * qty)}`}
                  </button>
                </div>
              </div>
            </div>

            {similar.length > 0 && (
              <section className="space-y-5">
                <h2 className="font-display text-2xl font-bold text-[#234B36]">
                  {t('customer:productDetail.similarProducts')}
                </h2>
                <div
                  className={`grid gap-3 sm:gap-5 ${
                    similar.length === 1
                      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
                      : 'grid-cols-1 min-[360px]:grid-cols-2 lg:grid-cols-4'
                  }`}
                >
                  {similar.map((item) => (
                    <ProductCard key={item.id} product={item} />
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </CustomerLayout>
  );
};
