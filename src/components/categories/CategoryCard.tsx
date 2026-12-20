import React from 'react';
import { Link } from 'react-router-dom';
import type { Category } from '../../types';
import { getCategoryIcon } from '../../utils/icons';

export const CategoryCard: React.FC<{ category: Category }> = ({ category }) => {
  const Icon = getCategoryIcon(category.icon_name);

  return (
    <Link
      to={`/category/${category.slug}`}
      className="group rounded-2xl border border-[#234B36]/10 bg-white p-4 flex flex-col items-center text-center gap-3 shadow-xs hover:shadow-md hover:border-[#234B36]/30 transition-all duration-200"
    >
      {category.image_url ? (
        <div className="h-20 w-20 rounded-2xl overflow-hidden bg-[#F1E8D5]/60">
          <img
            src={category.image_url}
            alt={category.name}
            loading="lazy"
            className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        </div>
      ) : (
        <div className="h-16 w-16 rounded-2xl bg-[#DCE8D9]/70 text-[var(--color-primary)] flex items-center justify-center group-hover:bg-[var(--color-primary)] group-hover:text-white transition-colors">
          <Icon className="h-7 w-7" />
        </div>
      )}

      <div className="space-y-1">
        <h3 className="font-display text-sm font-semibold text-[#26352B] group-hover:text-[var(--color-primary)] line-clamp-2">
          {category.name}
        </h3>
        {typeof category.product_count === 'number' && (
          <p className="text-xs text-[#A47752] font-medium">
            {category.product_count} {category.product_count === 1 ? 'product' : 'products'}
          </p>
        )}
      </div>
    </Link>
  );
};
