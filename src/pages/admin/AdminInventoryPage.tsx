import React, { useEffect, useState } from 'react';
import { Minus, Plus, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { StockStatusBadge } from '../../components/common/StatusBadge';
import { inventoryService } from '../../services/inventoryService';
import type { Product } from '../../types';

export const AdminInventoryPage: React.FC = () => {
  const { t } = useTranslation('admin');
  const [products, setProducts] = useState<Product[]>([]);
  const [filter, setFilter] = useState<'all' | 'low' | 'out'>('all');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const data = await inventoryService.getInventoryList();
      setProducts(data);
    } catch {
      toast.error('Failed to load inventory');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleQuickAdjust = async (product: Product, delta: number) => {
    const nextQty = Math.max(0, Number((product.stock_quantity + delta).toFixed(3)));
    try {
      await inventoryService.updateStock({
        productId: product.id,
        stockQuantity: nextQty,
      });
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, stock_quantity: nextQty } : p))
      );
      toast.success(`Updated ${product.name} stock to ${nextQty} ${product.unit}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Stock update failed');
    }
  };

  const handleDirectUpdate = async (
    product: Product,
    stockQuantity: number,
    lowStockThreshold: number,
    isAvailable: boolean
  ) => {
    try {
      await inventoryService.updateStock({
        productId: product.id,
        stockQuantity: Math.max(0, stockQuantity),
        lowStockThreshold: Math.max(0, lowStockThreshold),
        isAvailable,
      });
      setProducts((prev) =>
        prev.map((p) =>
          p.id === product.id
            ? {
                ...p,
                stock_quantity: Math.max(0, stockQuantity),
                low_stock_threshold: Math.max(0, lowStockThreshold),
                is_available: isAvailable,
              }
            : p
        )
      );
      toast.success(`Saved inventory for ${product.name}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Update failed');
    }
  };

  const filtered = products.filter((p) => {
    if (filter === 'out') return p.stock_quantity <= 0 || !p.is_available;
    if (filter === 'low') return p.stock_quantity > 0 && p.stock_quantity <= p.low_stock_threshold;
    return true;
  });

  const lowCount = products.filter(
    (p) => p.stock_quantity > 0 && p.stock_quantity <= p.low_stock_threshold
  ).length;
  const outCount = products.filter((p) => p.stock_quantity <= 0 || !p.is_available).length;

  return (
    <AdminLayout
      title={t('inventory.title')}
      subtitle={t('inventory.subtitle')}
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'all', label: `All (${products.length})` },
              { id: 'low', label: `Low Stock (${lowCount})` },
              { id: 'out', label: `Out of Stock / Disabled (${outCount})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id as typeof filter)}
                className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                  filter === tab.id
                    ? 'bg-[#234B36] text-white'
                    : 'bg-white border border-[#234B36]/15 text-[#26352B]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={load}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#234B36]/20 bg-white px-3.5 py-2 text-xs font-semibold text-[#234B36]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>

        {/* Mobile Card View */}
        <div className="md:hidden space-y-3">
          {loading ? (
            <div className="rounded-2xl bg-white p-6 text-center text-sm text-[#26352B]/60">
              Loading inventory...
            </div>
          ) : (
            filtered.map((p) => (
              <div
                key={p.id}
                className="rounded-2xl bg-white border border-[#234B36]/10 p-4 space-y-3 shadow-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-[#26352B]">{p.name}</p>
                    <p className="text-xs text-[#A47752]">{p.category?.name}</p>
                  </div>
                  <StockStatusBadge
                    stock={p.stock_quantity}
                    threshold={p.low_stock_threshold}
                    isAvailable={p.is_available}
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-gray-100">
                  <div className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleQuickAdjust(p, -1)}
                      className="rounded-xl border border-gray-200 p-2 min-h-[38px] min-w-[38px] flex items-center justify-center hover:bg-gray-100"
                      aria-label="Decrease stock"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="text-sm font-bold text-[#234B36] px-1">
                      {p.stock_quantity} {p.unit}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleQuickAdjust(p, 1)}
                      className="rounded-xl border border-gray-200 p-2 min-h-[38px] min-w-[38px] flex items-center justify-center hover:bg-gray-100"
                      aria-label="Increase stock"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs font-medium">
                    <input
                      type="checkbox"
                      checked={p.is_available}
                      onChange={(e) =>
                        handleDirectUpdate(
                          p,
                          p.stock_quantity,
                          p.low_stock_threshold,
                          e.target.checked
                        )
                      }
                      className="h-4 w-4 accent-[#234B36]"
                    />
                    Available
                  </label>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Tablet & Desktop Table */}
        <div className="hidden md:block rounded-2xl bg-white border border-[#234B36]/10 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F1E8D5]/60 text-xs uppercase text-[#26352B]/70">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Stock Quantity</th>
                  <th className="px-4 py-3">Low Threshold</th>
                  <th className="px-4 py-3">Available</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-[#26352B]/60">
                      Loading inventory...
                    </td>
                  </tr>
                ) : (
                  filtered.map((p) => (
                    <tr key={p.id}>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#26352B]">{p.name}</p>
                        <p className="text-xs text-[#A47752]">{p.category?.name}</p>
                      </td>
                      <td className="px-4 py-3">
                        <StockStatusBadge
                          stock={p.stock_quantity}
                          threshold={p.low_stock_threshold}
                          isAvailable={p.is_available}
                        />
                      </td>
                      <td className="px-4 py-3">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleQuickAdjust(p, -1)}
                            className="rounded-lg border border-gray-200 p-1 hover:bg-gray-100"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <input
                            type="number"
                            min="0"
                            step="1"
                            defaultValue={p.stock_quantity}
                            onBlur={(e) => {
                              const val = Number(e.target.value);
                              if (Number.isFinite(val) && val !== p.stock_quantity) {
                                handleDirectUpdate(
                                  p,
                                  val,
                                  p.low_stock_threshold,
                                  p.is_available
                                );
                              }
                            }}
                            className="w-20 rounded-lg border border-[#234B36]/20 px-2 py-1 text-center text-sm font-semibold"
                          />
                          <button
                            type="button"
                            onClick={() => handleQuickAdjust(p, 1)}
                            className="rounded-lg border border-gray-200 p-1 hover:bg-gray-100"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                          <span className="text-xs text-gray-500">{p.unit}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="number"
                          min="0"
                          defaultValue={p.low_stock_threshold}
                          onBlur={(e) => {
                            const val = Number(e.target.value);
                            if (Number.isFinite(val) && val !== p.low_stock_threshold) {
                              handleDirectUpdate(p, p.stock_quantity, val, p.is_available);
                            }
                          }}
                          className="w-20 rounded-lg border border-[#234B36]/20 px-2 py-1 text-center text-sm"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          checked={p.is_available}
                          onChange={(e) =>
                            handleDirectUpdate(
                              p,
                              p.stock_quantity,
                              p.low_stock_threshold,
                              e.target.checked
                            )
                          }
                          className="h-4 w-4 accent-[#234B36]"
                        />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};
