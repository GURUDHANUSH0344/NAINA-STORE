import React from 'react';
import { Link } from 'react-router-dom';
import { Eye, Minus, Plus, ShoppingBag, ShoppingBasket } from 'lucide-react';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import type { Product } from '../../types';
import { formatINR } from '../../utils/format';
import {
  getLocalizedCategoryName,
  getLocalizedProductName,
  getLocalizedUnit,
} from '../../utils/localize';
import { useCartStore } from '../../store/cartStore';
import { StockStatusBadge } from '../common/StatusBadge';

export const ProductCard: React.FC<{ product: Product }> = ({ product }) => {
  const { t, i18n } = useTranslation(['common', 'customer']);
  const lang = i18n.language || 'en';
  const displayName = getLocalizedProductName(product, lang);
  const displayCategory = getLocalizedCategoryName(
    product.category,
    lang,
    t('customer:products.freshGrocery')
  );
  const displayUnit = getLocalizedUnit(product.unit, lang);

  const { items, addItem, updateQuantity } = useCartStore();
  const cartItem = items.find((i) => i.productId === product.id);
  const primaryImage =
    product.images?.find((img) => img.is_primary)?.image_url || product.images?.[0]?.image_url;

  const handleAdd = () => {
    const res = addItem(product, 1);
    if (!res.ok) {
      toast.error(res.message || t('common:notifications.unableToAdd'));
    } else {
      toast.success(t('common:notifications.addedToCart', { name: displayName }));
    }
  };

  const handleChangeQty = (nextQty: number) => {
    const res = updateQuantity(product.id, nextQty);
    if (!res.ok && res.message) toast.error(res.message);
  };

  const isOutOfStock = !product.is_available || product.stock_quantity <= 0;

  return (
    <div className="group w-full min-w-0 flex flex-col rounded-2xl border border-[#234B36]/10 bg-white overflow-hidden shadow-xs hover:shadow-md hover:border-[#234B36]/25 transition-all duration-200">
      <Link
        to={`/product/${product.slug}`}
        className="relative block w-full aspect-[4/3] bg-[#F1E8D5]/40 overflow-hidden"
      >
        {primaryImage ? (
          <img
            src={primaryImage}
            alt={displayName}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="h-full w-full flex flex-col items-center justify-center text-[#A47752]/60">
            <ShoppingBasket className="h-9 w-9 sm:h-10 sm:w-10 mb-1" />
            <span className="text-[11px] sm:text-xs">{t('customer:products.freshGrocery')}</span>
          </div>
        )}
        <div className="absolute top-2 left-2 flex flex-wrap gap-1">
          {product.is_featured && (
            <span className="rounded-full bg-[#234B36] px-2 py-0.5 text-[10px] sm:text-[11px] font-semibold text-white">
              {t('customer:products.featured')}
            </span>
          )}
          {product.is_bestseller && (
            <span className="rounded-full bg-[#A47752] px-2 py-0.5 text-[10px] sm:text-[11px] font-semibold text-white">
              {t('customer:products.bestseller')}
            </span>
          )}
        </div>
      </Link>

      <div className="flex-1 min-w-0 p-2.5 sm:p-4 flex flex-col justify-between gap-2 sm:gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-1 mb-1 min-w-0">
            <span className="min-w-0 flex-1 text-[11px] sm:text-xs font-medium text-[#A47752] truncate">
              {displayCategory}
            </span>
            <StockStatusBadge
              stock={product.stock_quantity}
              threshold={product.low_stock_threshold}
              isAvailable={product.is_available}
            />
          </div>

          <Link to={`/product/${product.slug}`} className="block min-w-0">
            <h3 className="font-display text-sm sm:text-base font-semibold text-[#26352B] group-hover:text-[var(--color-primary)] line-clamp-2 break-words">
              {displayName}
            </h3>
          </Link>
        </div>

        <div className="space-y-2 sm:space-y-2.5 pt-1 min-w-0">
          <div className="flex items-baseline justify-between gap-1 min-w-0">
            <div className="min-w-0 truncate">
              <span className="text-base sm:text-lg font-bold text-[var(--color-primary)]">
                {formatINR(product.price)}
              </span>
              <span className="ml-1 text-[11px] sm:text-xs text-[#26352B]/65">
                / {displayUnit}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 w-full">
            {cartItem ? (
              <div className="flex-1 min-w-0 min-h-[38px] sm:min-h-[40px] flex items-center justify-between rounded-xl border border-[#234B36] bg-[#DCE8D9]/50 px-1 sm:px-2 py-1">
                <button
                  type="button"
                  onClick={() => handleChangeQty(cartItem.quantity - 1)}
                  className="rounded-lg p-1 sm:p-1.5 text-[#234B36] hover:bg-white shrink-0"
                  aria-label={t('customer:cart.decreaseQty')}
                >
                  <Minus className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </button>
                <span className="text-[11px] sm:text-sm font-bold text-[#234B36] truncate px-0.5 sm:px-1">
                  {cartItem.quantity} {displayUnit}
                </span>
                <button
                  type="button"
                  onClick={() => handleChangeQty(cartItem.quantity + 1)}
                  className="rounded-lg p-1 sm:p-1.5 text-[#234B36] hover:bg-white shrink-0"
                  aria-label={t('customer:cart.increaseQty')}
                >
                  <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={isOutOfStock}
                onClick={handleAdd}
                className="flex-1 min-w-0 min-h-[38px] sm:min-h-[40px] inline-flex items-center justify-center gap-1 sm:gap-1.5 rounded-xl bg-[var(--color-primary)] px-2 sm:px-3 py-1.5 sm:py-2 text-[11px] sm:text-xs font-semibold text-white hover:opacity-95 transition disabled:bg-gray-300 disabled:text-gray-600 disabled:cursor-not-allowed"
              >
                <ShoppingBag className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                <span className="truncate">
                  {isOutOfStock ? t('common:actions.unavailable') : t('common:actions.addToCart')}
                </span>
              </button>
            )}

            <Link
              to={`/product/${product.slug}`}
              className="min-h-[38px] min-w-[36px] sm:min-h-[40px] sm:min-w-[40px] inline-flex items-center justify-center rounded-xl border border-[#234B36]/20 p-1.5 sm:p-2 text-[#234B36] hover:bg-[#F1E8D5] transition shrink-0"
              title={t('common:actions.viewDetails')}
              aria-label={`${t('common:actions.viewDetails')} - ${displayName}`}
            >
              <Eye className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
