import React, { useEffect, useState } from 'react';
import { Loader2, Save, Eye, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { shopSettingsService } from '../../services/shopSettingsService';
import { useShopStore } from '../../store/shopStore';
import type { ShopSettings } from '../../types';

export const AdminShopSettingsPage: React.FC = () => {
  const { t } = useTranslation('admin');
  const { settings, setSettings } = useShopStore();
  const [form, setForm] = useState<ShopSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  useEffect(() => {
    shopSettingsService
      .getSettings()
      .then((db) => {
        if (db) {
          setForm(db);
          setSettings(db);
        }
      })
      .catch(() => {});
  }, [setSettings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.shop_name.trim()) {
      toast.error('Shop Name cannot be empty');
      return;
    }
    setSaving(true);
    try {
      const updated = await shopSettingsService.updateSettings(form.id, {
        shop_name: form.shop_name.trim(),
        tagline: form.tagline.trim(),
        description: form.description.trim(),
        phone: form.phone.trim(),
        whatsapp_number: form.whatsapp_number.trim(),
        email: form.email.trim(),
        address: form.address.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        postal_code: form.postal_code.trim(),
        opening_time: form.opening_time,
        closing_time: form.closing_time,
        working_days: form.working_days.trim(),
        social_links: form.social_links,
        website_title: form.website_title.trim(),
        website_description: form.website_description.trim(),
        footer_text: form.footer_text.trim(),
      });
      setForm(updated);
      setSettings(updated);
      toast.success('Shop settings saved and live on storefront!');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save shop settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout
      title={t('settings.title')}
      subtitle={t('settings.subtitle')}
    >
      <form onSubmit={handleSave} className="space-y-6">
        {/* Core Identity */}
        <section className="rounded-2xl bg-white p-6 border border-[#234B36]/10 shadow-xs space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#234B36]">Store Identity</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Shop Name *</label>
              <input
                type="text"
                required
                value={form.shop_name}
                onChange={(e) => setForm({ ...form, shop_name: e.target.value })}
                className="w-full rounded-xl border border-[#234B36]/20 px-3.5 py-2.5 text-sm focus:border-[#234B36] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Shop Tagline</label>
              <input
                type="text"
                value={form.tagline}
                onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                className="w-full rounded-xl border border-[#234B36]/20 px-3.5 py-2.5 text-sm focus:border-[#234B36] focus:outline-none"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium mb-1">Shop Description</label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full rounded-xl border border-[#234B36]/20 px-3.5 py-2.5 text-sm focus:border-[#234B36] focus:outline-none"
              />
            </div>
          </div>
        </section>

        {/* Contact & Address */}
        <section className="rounded-2xl bg-white p-6 border border-[#234B36]/10 shadow-xs space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#234B36]">
            Contact & Store Location
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Phone Number</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full rounded-xl border border-[#234B36]/20 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">
                WhatsApp Number (with country code, e.g. 919876543210)
              </label>
              <input
                type="text"
                value={form.whatsapp_number}
                onChange={(e) => setForm({ ...form, whatsapp_number: e.target.value })}
                className="w-full rounded-xl border border-[#234B36]/20 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Email Address</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full rounded-xl border border-[#234B36]/20 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div className="md:col-span-3">
              <label className="block text-sm font-medium mb-1">Shop Street Address</label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full rounded-xl border border-[#234B36]/20 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">City</label>
              <input
                type="text"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="w-full rounded-xl border border-[#234B36]/20 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">State</label>
              <input
                type="text"
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
                className="w-full rounded-xl border border-[#234B36]/20 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Postal Code</label>
              <input
                type="text"
                value={form.postal_code}
                onChange={(e) => setForm({ ...form, postal_code: e.target.value })}
                className="w-full rounded-xl border border-[#234B36]/20 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>
        </section>

        {/* Hours & SEO */}
        <section className="rounded-2xl bg-white p-6 border border-[#234B36]/10 shadow-xs space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#234B36]">
            Opening Hours, Social & SEO Metadata
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Opening Time</label>
              <input
                type="time"
                value={form.opening_time}
                onChange={(e) => setForm({ ...form, opening_time: e.target.value })}
                className="w-full rounded-xl border border-[#234B36]/20 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Closing Time</label>
              <input
                type="time"
                value={form.closing_time}
                onChange={(e) => setForm({ ...form, closing_time: e.target.value })}
                className="w-full rounded-xl border border-[#234B36]/20 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Working Days</label>
              <input
                type="text"
                value={form.working_days}
                onChange={(e) => setForm({ ...form, working_days: e.target.value })}
                className="w-full rounded-xl border border-[#234B36]/20 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Instagram URL</label>
              <input
                type="url"
                value={form.social_links?.instagram || ''}
                onChange={(e) =>
                  setForm({
                    ...form,
                    social_links: { ...form.social_links, instagram: e.target.value },
                  })
                }
                placeholder="https://instagram.com/..."
                className="w-full rounded-xl border border-[#234B36]/20 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Facebook URL</label>
              <input
                type="url"
                value={form.social_links?.facebook || ''}
                onChange={(e) =>
                  setForm({
                    ...form,
                    social_links: { ...form.social_links, facebook: e.target.value },
                  })
                }
                placeholder="https://facebook.com/..."
                className="w-full rounded-xl border border-[#234B36]/20 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Browser Website Title</label>
              <input
                type="text"
                value={form.website_title}
                onChange={(e) => setForm({ ...form, website_title: e.target.value })}
                className="w-full rounded-xl border border-[#234B36]/20 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div className="md:col-span-3">
              <label className="block text-sm font-medium mb-1">Footer Copyright Text</label>
              <input
                type="text"
                value={form.footer_text}
                onChange={(e) => setForm({ ...form, footer_text: e.target.value })}
                className="w-full rounded-xl border border-[#234B36]/20 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>
        </section>

        {previewOpen && (
          <div className="rounded-2xl border-2 border-[#234B36] bg-[#F1E8D5] p-5 space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#A47752]">
              Live Storefront Preview
            </p>
            <h3 className="font-display text-2xl font-bold text-[#234B36]">{form.shop_name}</h3>
            <p className="text-sm text-[#26352B]">{form.tagline}</p>
            <p className="text-xs text-[#26352B]/75">
              {form.phone} · WhatsApp: {form.whatsapp_number} · {form.address}, {form.city}
            </p>
            <p className="text-xs text-[#26352B]/60 pt-2 border-t border-[#234B36]/15">
              {form.footer_text}
            </p>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => setForm(settings)}
            className="inline-flex items-center gap-2 rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-[#26352B] hover:bg-gray-50"
          >
            <RotateCcw className="h-4 w-4" />
            Cancel
          </button>
          <button
            type="button"
            onClick={() => setPreviewOpen((v) => !v)}
            className="inline-flex items-center gap-2 rounded-xl border border-[#234B36]/25 bg-[#DCE8D9]/60 px-4 py-2.5 text-sm font-medium text-[#234B36]"
          >
            <Eye className="h-4 w-4" />
            {previewOpen ? 'Hide Preview' : 'Preview'}
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-[#234B36] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1a3828] disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>
    </AdminLayout>
  );
};
