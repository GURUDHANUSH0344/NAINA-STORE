import React, { useEffect, useState } from 'react';
import { Loader2, Plus, Save, X } from 'lucide-react';
import { toast } from 'sonner';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { shopSettingsService } from '../../services/shopSettingsService';
import { useShopStore } from '../../store/shopStore';
import type { DeliverySettings } from '../../types';

export const AdminDeliveryPage: React.FC = () => {
  const { deliverySettings, setDeliverySettings } = useShopStore();
  const [form, setForm] = useState<DeliverySettings>(deliverySettings);
  const [newArea, setNewArea] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    shopSettingsService
      .getDeliverySettings()
      .then((db) => {
        if (db) {
          setForm(db);
          setDeliverySettings(db);
        }
      })
      .catch(() => {});
  }, [setDeliverySettings]);

  const handleAddArea = () => {
    const clean = newArea.trim();
    if (!clean) return;
    if (!form.delivery_areas.includes(clean)) {
      setForm({ ...form, delivery_areas: [...form.delivery_areas, clean] });
    }
    setNewArea('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await shopSettingsService.updateDeliverySettings(form.id, {
        delivery_charge: Number(form.delivery_charge) || 0,
        free_delivery_threshold: Number(form.free_delivery_threshold) || 0,
        min_order_amount: Number(form.min_order_amount) || 0,
        is_delivery_available: form.is_delivery_available,
        delivery_areas: form.delivery_areas,
        estimated_delivery_text: form.estimated_delivery_text.trim(),
      });
      setForm(updated);
      setDeliverySettings(updated);
      toast.success('Delivery rules saved and active at checkout!');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save delivery settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout
      title="Delivery Settings"
      subtitle="Configure delivery fees, free delivery thresholds, minimum order, and service areas"
    >
      <form onSubmit={handleSave} className="max-w-3xl space-y-6">
        <section className="rounded-2xl bg-white p-6 border border-[#234B36]/10 shadow-xs space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Delivery Charge (₹)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.delivery_charge}
                onChange={(e) =>
                  setForm({ ...form, delivery_charge: Number(e.target.value) || 0 })
                }
                className="w-full rounded-xl border border-[#234B36]/20 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">
                Free Delivery Above (₹) (0 = disabled)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.free_delivery_threshold}
                onChange={(e) =>
                  setForm({ ...form, free_delivery_threshold: Number(e.target.value) || 0 })
                }
                className="w-full rounded-xl border border-[#234B36]/20 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Minimum Order Amount (₹)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.min_order_amount}
                onChange={(e) =>
                  setForm({ ...form, min_order_amount: Number(e.target.value) || 0 })
                }
                className="w-full rounded-xl border border-[#234B36]/20 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Estimated Delivery Information</label>
            <input
              type="text"
              value={form.estimated_delivery_text}
              onChange={(e) => setForm({ ...form, estimated_delivery_text: e.target.value })}
              className="w-full rounded-xl border border-[#234B36]/20 px-3 py-2 text-sm"
            />
          </div>

          <label className="flex items-center gap-2.5 text-sm font-medium">
            <input
              type="checkbox"
              checked={form.is_delivery_available}
              onChange={(e) => setForm({ ...form, is_delivery_available: e.target.checked })}
              className="h-4 w-4 accent-[#234B36]"
            />
            Delivery Service Currently Available
          </label>
        </section>

        <section className="rounded-2xl bg-white p-6 border border-[#234B36]/10 shadow-xs space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#234B36]">
            Supported Delivery Areas
          </h2>
          <div className="flex gap-2">
            <input
              type="text"
              value={newArea}
              onChange={(e) => setNewArea(e.target.value)}
              placeholder="Add area or locality..."
              className="flex-1 rounded-xl border border-[#234B36]/20 px-3 py-2 text-sm"
            />
            <button
              type="button"
              onClick={handleAddArea}
              className="inline-flex items-center gap-1 rounded-xl bg-[#F1E8D5] px-4 py-2 text-sm font-semibold text-[#234B36]"
            >
              <Plus className="h-4 w-4" /> Add
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {form.delivery_areas.map((area) => (
              <span
                key={area}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#DCE8D9] px-3 py-1 text-xs font-medium text-[#234B36]"
              >
                {area}
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      delivery_areas: form.delivery_areas.filter((a) => a !== area),
                    })
                  }
                  className="hover:text-red-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </span>
            ))}
          </div>
        </section>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-[#234B36] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1a3828]"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {saving ? 'Saving...' : 'Save Delivery Settings'}
        </button>
      </form>
    </AdminLayout>
  );
};
