import React, { useEffect, useState } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { ImageUploader } from '../../components/common/ImageUploader';
import { offerService } from '../../services/offerService';
import { categoryService } from '../../services/categoryService';
import { productService } from '../../services/productService';
import { formatDate, formatINR } from '../../utils/format';
import type { Category, Offer, Product } from '../../types';

export const AdminOffersPage: React.FC = () => {
  const { t } = useTranslation('admin');
  const [offers, setOffers] = useState<Offer[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [saving, setSaving] = useState(false);

  const today = new Date().toISOString().slice(0, 10);
  const nextMonth = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);

  const [form, setForm] = useState({
    name: '',
    description: '',
    discount_type: 'percentage' as 'percentage' | 'fixed',
    discount_value: '10',
    min_order_amount: '0',
    start_date: today,
    end_date: nextMonth,
    applicable_category_ids: [] as string[],
    applicable_product_ids: [] as string[],
    banner_url: '',
    banner_path: '',
    is_active: true,
  });

  const load = async () => {
    try {
      const [o, c, p] = await Promise.all([
        offerService.getOffers(true),
        categoryService.getCategories(true),
        productService.getProducts({ includeUnavailable: true, pageSize: 200 }),
      ]);
      setOffers(o);
      setCategories(c);
      setProducts(p.products);
    } catch {
      toast.error('Failed to load offers');
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      await offerService.saveOffer({
        name: form.name.trim(),
        description: form.description.trim(),
        discount_type: form.discount_type,
        discount_value: Number(form.discount_value) || 0,
        min_order_amount: Number(form.min_order_amount) || 0,
        start_date: new Date(`${form.start_date}T00:00:00`).toISOString(),
        end_date: new Date(`${form.end_date}T23:59:59`).toISOString(),
        applicable_category_ids: form.applicable_category_ids,
        applicable_product_ids: form.applicable_product_ids,
        banner_url: form.banner_url,
        banner_path: form.banner_path,
        is_active: form.is_active,
      });
      toast.success('Promotional offer created');
      setForm({
        name: '',
        description: '',
        discount_type: 'percentage',
        discount_value: '10',
        min_order_amount: '0',
        start_date: today,
        end_date: nextMonth,
        applicable_category_ids: [],
        applicable_product_ids: [],
        banner_url: '',
        banner_path: '',
        is_active: true,
      });
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create offer');
    } finally {
      setSaving(false);
    }
  };

  const toggleOffer = async (offer: Offer) => {
    try {
      const updated = await offerService.saveOffer({ ...offer, is_active: !offer.is_active });
      setOffers((prev) => prev.map((o) => (o.id === offer.id ? updated : o)));
    } catch {
      toast.error('Failed to update offer');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await offerService.deleteOffer(id);
      setOffers((prev) => prev.filter((o) => o.id !== id));
      toast.success('Offer deleted');
    } catch {
      toast.error('Failed to delete offer');
    }
  };

  return (
    <AdminLayout
      title={t('offers.title')}
      subtitle={t('offers.subtitle')}
    >
      <div className="space-y-6">
        <form
          onSubmit={handleCreate}
          className="rounded-2xl bg-white border border-[#234B36]/10 p-6 shadow-xs space-y-4"
        >
          <h2 className="font-display text-lg font-semibold text-[#234B36]">
            Create New Offer
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Offer Name *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Weekend Fresh 10% Off"
                className="w-full rounded-xl border border-[#234B36]/20 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Discount Type</label>
              <select
                value={form.discount_type}
                onChange={(e) =>
                  setForm({
                    ...form,
                    discount_type: e.target.value as 'percentage' | 'fixed',
                  })
                }
                className="w-full rounded-xl border border-[#234B36]/20 px-3 py-2 text-sm"
              >
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed Amount (₹)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">
                Discount Value ({form.discount_type === 'percentage' ? '%' : '₹'}) *
              </label>
              <input
                type="number"
                min="1"
                step="0.01"
                required
                value={form.discount_value}
                onChange={(e) => setForm({ ...form, discount_value: e.target.value })}
                className="w-full rounded-xl border border-[#234B36]/20 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Minimum Order Amount (₹)</label>
              <input
                type="number"
                min="0"
                value={form.min_order_amount}
                onChange={(e) => setForm({ ...form, min_order_amount: e.target.value })}
                className="w-full rounded-xl border border-[#234B36]/20 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Start Date</label>
              <input
                type="date"
                required
                value={form.start_date}
                onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                className="w-full rounded-xl border border-[#234B36]/20 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">End Date</label>
              <input
                type="date"
                required
                value={form.end_date}
                onChange={(e) => setForm({ ...form, end_date: e.target.value })}
                className="w-full rounded-xl border border-[#234B36]/20 px-3 py-2 text-sm"
              />
            </div>
            <div className="md:col-span-3">
              <label className="block text-xs font-medium mb-1">Description</label>
              <input
                type="text"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Applies to orders above minimum threshold..."
                className="w-full rounded-xl border border-[#234B36]/20 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">
                Limit to Categories (optional, hold Ctrl to multi-select)
              </label>
              <select
                multiple
                value={form.applicable_category_ids}
                onChange={(e) =>
                  setForm({
                    ...form,
                    applicable_category_ids: Array.from(e.target.selectedOptions).map(
                      (o) => o.value
                    ),
                  })
                }
                className="w-full h-28 rounded-xl border border-[#234B36]/20 p-2 text-xs"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">
                Limit to Products (optional)
              </label>
              <select
                multiple
                value={form.applicable_product_ids}
                onChange={(e) =>
                  setForm({
                    ...form,
                    applicable_product_ids: Array.from(e.target.selectedOptions).map(
                      (o) => o.value
                    ),
                  })
                }
                className="w-full h-28 rounded-xl border border-[#234B36]/20 p-2 text-xs"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <ImageUploader
                bucket="promotional-banners"
                folder="offers"
                currentUrl={form.banner_url}
                label="Offer Banner (optional)"
                aspectClass="h-28 w-full"
                onUploaded={(res) =>
                  setForm((prev) => ({
                    ...prev,
                    banner_url: res.publicUrl,
                    banner_path: res.storagePath,
                  }))
                }
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-[#234B36] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1a3828]"
          >
            {saving ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {saving ? 'Saving...' : 'Create Offer'}
          </button>
        </form>

        {/* Offers List */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {offers.map((offer) => (
            <div
              key={offer.id}
              className="rounded-2xl bg-white border border-[#234B36]/10 p-5 shadow-xs space-y-3"
            >
              {offer.banner_url && (
                <img
                  src={offer.banner_url}
                  alt={offer.name}
                  className="h-32 w-full object-cover rounded-xl"
                />
              )}
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-display font-semibold text-[#234B36]">{offer.name}</h3>
                  <p className="text-xs text-[#26352B]/70 mt-0.5">{offer.description}</p>
                </div>
                <span className="rounded-full bg-[#DCE8D9] px-3 py-1 text-xs font-bold text-[#234B36]">
                  {offer.discount_type === 'percentage'
                    ? `${offer.discount_value}% OFF`
                    : `${formatINR(offer.discount_value)} OFF`}
                </span>
              </div>
              <p className="text-xs text-[#A47752]">
                Valid: {formatDate(offer.start_date)} – {formatDate(offer.end_date)} · Min order:{' '}
                {formatINR(offer.min_order_amount)}
              </p>
              <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => toggleOffer(offer)}
                  className="text-xs font-semibold text-[#234B36] hover:underline"
                >
                  {offer.is_active ? 'Deactivate Offer' : 'Activate Offer'}
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(offer.id)}
                  className="inline-flex items-center gap-1 text-xs text-red-600 hover:underline"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </AdminLayout>
  );
};
