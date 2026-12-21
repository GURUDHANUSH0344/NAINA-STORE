import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { Category } from '../../types';
import { getCategoryIcon } from '../../utils/icons';
import { getLocalizedCategoryName } from '../../utils/localize';

export const CategoryCard: React.FC<{ category: Category }> = ({ category }) => {
  const { t, i18n } = useTranslation('customer');
  const Icon = getCategoryIcon(category.icon_name);
  const displayName = getLocalizedCategoryName(category, i18n.language || 'en');

  return (
    <Link
      to={`/category/${category.slug}`}
      className="group w-full min-w-0 rounded-2xl border border-[#234B36]/10 bg-white p-3 sm:p-4 flex flex-col items-center text-center gap-2.5 sm:gap-3 shadow-xs hover:shadow-md hover:border-[#234B36]/30 transition-all duration-200"
    >
      {category.image_url ? (
        <div className="h-16 w-16 sm:h-20 sm:w-20 rounded-2xl overflow-hidden bg-[#F1E8D5]/60 shrink-0">
          <img
            src={category.image_url}
            alt={displayName}
            loading="lazy"
            className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        </div>
      ) : (
        <div className="h-14 w-14 sm:h-16 sm:w-16 rounded-2xl bg-[#DCE8D9]/70 text-[var(--color-primary)] flex items-center justify-center group-hover:bg-[var(--color-primary)] group-hover:text-white transition-colors shrink-0">
          <Icon className="h-6 w-6 sm:h-7 sm:w-7" />
        </div>
      )}

      <div className="space-y-1 min-w-0 w-full">
        <h3 className="font-display text-xs sm:text-sm font-semibold text-[#26352B] group-hover:text-[var(--color-primary)] line-clamp-2 break-words">
          {displayName}
        </h3>
        {typeof category.product_count === 'number' && (
          <p className="text-[11px] sm:text-xs text-[#A47752] font-medium">
            {t('categories.productCount', { count: category.product_count })}
          </p>
        )}
      </div>
    </Link>
  );
};
