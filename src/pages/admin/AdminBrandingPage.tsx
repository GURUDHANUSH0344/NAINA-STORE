import React, { useEffect, useState } from 'react';
import { Loader2, Plus, Save, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { ImageUploader } from '../../components/common/ImageUploader';
import { shopSettingsService } from '../../services/shopSettingsService';
import { storageService } from '../../services/storageService';
import { useShopStore } from '../../store/shopStore';
import type { Banner, ShopColors } from '../../types';

export const AdminBrandingPage: React.FC = () => {
  const { t } = useTranslation('admin');
  const { settings, setSettings } = useShopStore();
  const [colors, setColors] = useState<ShopColors>(settings.colors);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [savingColors, setSavingColors] = useState(false);

  const [newBanner, setNewBanner] = useState({
    title: '',
    subtitle: '',
    button_text: 'Shop Now',
    button_link: '/products',
    placement: 'hero' as Banner['placement'],
    image_url: '',
    storage_path: '',
  });
  const [savingBanner, setSavingBanner] = useState(false);

  useEffect(() => {
    setColors(settings.colors);
    shopSettingsService
      .getBanners(true)
      .then(setBanners)
      .catch(() => {});
  }, [settings]);

  const handleLogoUploaded = async (res: { publicUrl: string; storagePath: string }) => {
    try {
      const updated = await shopSettingsService.updateSettings(settings.id, {
        logo_url: res.publicUrl,
        logo_path: res.storagePath,
      });
      setSettings(updated);
      toast.success('Shop logo updated');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save logo');
    }
  };

  const handleRemoveLogo = async () => {
    try {
      if (settings.logo_path) {
        await storageService.deleteImage('shop-assets', settings.logo_path).catch(() => {});
      }
      const updated = await shopSettingsService.updateSettings(settings.id, {
        logo_url: '',
        logo_path: '',
      });
      setSettings(updated);
      toast.success('Shop logo removed');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to remove logo');
    }
  };

  const handleFaviconUploaded = async (res: { publicUrl: string; storagePath: string }) => {
    try {
      const updated = await shopSettingsService.updateSettings(settings.id, {
        favicon_url: res.publicUrl,
        favicon_path: res.storagePath,
      });
      setSettings(updated);
      toast.success('Favicon updated');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update favicon');
    }
  };

  const handleSaveColors = async () => {
    setSavingColors(true);
    try {
      const updated = await shopSettingsService.updateSettings(settings.id, { colors });
      setSettings(updated);
      toast.success('Theme colors updated across storefront');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update theme colors');
    } finally {
      setSavingColors(false);
    }
  };

  const handleCreateBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBanner.title.trim()) {
      toast.error('Banner title is required');
      return;
    }
    setSavingBanner(true);
    try {
      const created = await shopSettingsService.saveBanner({
        ...newBanner,
        display_order: banners.length + 1,
        is_active: true,
      });
      setBanners((prev) => [...prev, created]);
      setNewBanner({
        title: '',
        subtitle: '',
        button_text: 'Shop Now',
        button_link: '/products',
        placement: 'hero',
        image_url: '',
        storage_path: '',
      });
      toast.success('Banner added');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to add banner');
    } finally {
      setSavingBanner(false);
    }
  };

  const handleToggleBanner = async (banner: Banner) => {
    try {
      const updated = await shopSettingsService.saveBanner({
        ...banner,
        is_active: !banner.is_active,
      });
      setBanners((prev) => prev.map((b) => (b.id === banner.id ? updated : b)));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update banner');
    }
  };

  const handleDeleteBanner = async (banner: Banner) => {
    try {
      await shopSettingsService.deleteBanner(banner.id);
      if (banner.storage_path) {
        await storageService.deleteImage('promotional-banners', banner.storage_path).catch(() => {});
      }
      setBanners((prev) => prev.filter((b) => b.id !== banner.id));
      toast.success('Banner deleted');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete banner');
    }
  };

  return (
    <AdminLayout
      title={t('branding.title')}
      subtitle={t('branding.subtitle')}
    >
      <div className="space-y-6 w-full min-w-0">
        {/* Logo & Favicon */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
          <div className="min-w-0 rounded-2xl bg-white p-4 sm:p-6 border border-[#234B36]/10 shadow-xs">
            <h2 className="font-display text-lg font-semibold text-[#234B36] mb-3">Shop Logo</h2>
            <ImageUploader
              bucket="shop-assets"
              folder="logo"
              currentUrl={settings.logo_url}
              label=""
              onUploaded={handleLogoUploaded}
              onRemove={handleRemoveLogo}
            />
          </div>

          <div className="min-w-0 rounded-2xl bg-white p-4 sm:p-6 border border-[#234B36]/10 shadow-xs">
            <h2 className="font-display text-lg font-semibold text-[#234B36] mb-3">
              Website Favicon
            </h2>
            <ImageUploader
              bucket="shop-assets"
              folder="favicon"
              currentUrl={settings.favicon_url}
              label=""
              onUploaded={handleFaviconUploaded}
            />
          </div>
        </div>

        {/* Theme Colors */}
        <section className="min-w-0 rounded-2xl bg-white p-4 sm:p-6 border border-[#234B36]/10 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="font-display text-lg font-semibold text-[#234B36]">
                Theme Color Palette
              </h2>
              <p className="text-xs text-[#26352B]/65">
                Customize storefront colors without touching source code.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setColors({
                  primary: '#234B36',
                  beige: '#F1E8D5',
                  earth: '#A47752',
                  softGreen: '#DCE8D9',
                  darkText: '#26352B',
                })
              }
              className="text-xs font-medium text-[#A47752] hover:underline text-left"
            >
              Reset to Forest Green & Beige Default
            </button>
          </div>

          <div className="grid grid-cols-1 min-[420px]:grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-4">
            {(
              [
                ['primary', 'Forest Green'],
                ['beige', 'Warm Beige'],
                ['earth', 'Earth Brown'],
                ['softGreen', 'Soft Green'],
                ['darkText', 'Dark Text'],
              ] as const
            ).map(([key, label]) => (
              <div key={key} className="min-w-0 space-y-1.5">
                <label className="block text-xs font-medium text-[#26352B] truncate">{label}</label>
                <div className="flex items-center gap-2 rounded-xl border border-[#234B36]/20 p-2 min-w-0">
                  <input
                    type="color"
                    value={colors[key]}
                    onChange={(e) => setColors({ ...colors, [key]: e.target.value })}
                    className="h-8 w-8 rounded cursor-pointer border-0 shrink-0"
                  />
                  <span className="text-xs font-mono truncate">{colors[key]}</span>
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            disabled={savingColors}
            onClick={handleSaveColors}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#234B36] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1a3828] disabled:opacity-60"
          >
            {savingColors ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save Theme Colors
          </button>
        </section>

        {/* Banners */}
        <section className="min-w-0 rounded-2xl bg-white p-4 sm:p-6 border border-[#234B36]/10 shadow-xs space-y-5">
          <h2 className="font-display text-lg font-semibold text-[#234B36]">
            Homepage & Promotional Banners
          </h2>

          <form
            onSubmit={handleCreateBanner}
            className="rounded-2xl bg-[#F1E8D5]/40 p-4 border border-[#A47752]/20 space-y-4 min-w-0"
          >
            <h3 className="text-sm font-semibold text-[#234B36]">Add New Banner</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="min-w-0">
                <label className="block text-xs font-medium mb-1">Banner Title *</label>
                <input
                  type="text"
                  required
                  value={newBanner.title}
                  onChange={(e) => setNewBanner({ ...newBanner, title: e.target.value })}
                  placeholder="Fresh Harvest Sale"
                  className="w-full rounded-xl border border-[#234B36]/20 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div className="min-w-0">
                <label className="block text-xs font-medium mb-1">Placement</label>
                <select
                  value={newBanner.placement}
                  onChange={(e) =>
                    setNewBanner({
                      ...newBanner,
                      placement: e.target.value as Banner['placement'],
                    })
                  }
                  className="w-full rounded-xl border border-[#234B36]/20 bg-white px-3 py-2 text-sm"
                >
                  <option value="hero">Hero Banner</option>
                  <option value="promo">Promotional Banner</option>
                  <option value="offer">Offer Banner</option>
                </select>
              </div>
              <div className="md:col-span-2 min-w-0">
                <label className="block text-xs font-medium mb-1">Subtitle</label>
                <input
                  type="text"
                  value={newBanner.subtitle}
                  onChange={(e) => setNewBanner({ ...newBanner, subtitle: e.target.value })}
                  placeholder="Farm-fresh produce delivered in 60 minutes."
                  className="w-full rounded-xl border border-[#234B36]/20 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div className="min-w-0">
                <label className="block text-xs font-medium mb-1">Button Text</label>
                <input
                  type="text"
                  value={newBanner.button_text}
                  onChange={(e) => setNewBanner({ ...newBanner, button_text: e.target.value })}
                  className="w-full rounded-xl border border-[#234B36]/20 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div className="min-w-0">
                <label className="block text-xs font-medium mb-1">Button Destination Link</label>
                <input
                  type="text"
                  value={newBanner.button_link}
                  onChange={(e) => setNewBanner({ ...newBanner, button_link: e.target.value })}
                  placeholder="/products"
                  className="w-full rounded-xl border border-[#234B36]/20 bg-white px-3 py-2 text-sm"
                />
              </div>
            </div>

            <ImageUploader
              bucket="promotional-banners"
              folder="homepage"
              currentUrl={newBanner.image_url}
              label="Banner Image"
              onUploaded={(res) =>
                setNewBanner((prev) => ({
                  ...prev,
                  image_url: res.publicUrl,
                  storage_path: res.storagePath,
                }))
              }
            />

            <button
              type="submit"
              disabled={savingBanner}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#234B36] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1a3828]"
            >
              <Plus className="h-4 w-4" />
              {savingBanner ? 'Adding...' : 'Add Banner'}
            </button>
          </form>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {banners.map((b) => (
              <div
                key={b.id}
                className="min-w-0 rounded-2xl border border-[#234B36]/15 overflow-hidden bg-white flex flex-col"
              >
                {b.image_url && (
                  <img
                    src={b.image_url}
                    alt={b.title}
                    className="h-36 w-full object-cover"
                    loading="lazy"
                  />
                )}
                <div className="p-4 flex-1 flex flex-col justify-between gap-3 min-w-0">
                  <div className="min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-[#DCE8D9] px-2.5 py-0.5 text-[11px] font-semibold text-[#234B36] uppercase">
                        {b.placement}
                      </span>
                      <span
                        className={`text-xs font-semibold ${
                          b.is_active ? 'text-[#234B36]' : 'text-gray-400'
                        }`}
                      >
                        {b.is_active ? 'Active' : 'Hidden'}
                      </span>
                    </div>
                    <h4 className="font-display text-base font-semibold mt-2 break-words">
                      {b.title}
                    </h4>
                    <p className="text-xs text-[#26352B]/70 mt-1 break-words">{b.subtitle}</p>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-100">
                    <button
                      type="button"
                      onClick={() => handleToggleBanner(b)}
                      className="text-xs font-semibold text-[#234B36] hover:underline"
                    >
                      {b.is_active ? 'Disable Banner' : 'Enable Banner'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteBanner(b)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:underline"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </AdminLayout>
  );
};
