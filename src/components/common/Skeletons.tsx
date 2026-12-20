import React from 'react';

export const ProductCardSkeleton: React.FC = () => (
  <div className="rounded-2xl border border-[#234B36]/10 bg-white p-4 animate-pulse">
    <div className="h-44 w-full rounded-xl bg-[#F1E8D5]" />
    <div className="mt-3 h-3 w-1/3 rounded bg-[#DCE8D9]" />
    <div className="mt-2 h-5 w-3/4 rounded bg-[#F1E8D5]" />
    <div className="mt-3 flex items-center justify-between">
      <div className="h-5 w-1/4 rounded bg-[#DCE8D9]" />
      <div className="h-9 w-24 rounded-xl bg-[#F1E8D5]" />
    </div>
  </div>
);

export const TableRowSkeleton: React.FC<{ cols?: number; rows?: number }> = ({
  cols = 5,
  rows = 5,
}) => (
  <div className="space-y-2 animate-pulse">
    {Array.from({ length: rows }).map((_, rIdx) => (
      <div key={rIdx} className="grid gap-3 rounded-xl bg-white p-4" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {Array.from({ length: cols }).map((__, cIdx) => (
          <div key={cIdx} className="h-4 rounded bg-[#F1E8D5]" />
        ))}
      </div>
    ))}
  </div>
);
