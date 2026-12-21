import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Eye, EyeOff, Plus, Save, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { shopSettingsService } from '../../services/shopSettingsService';
import type { HomepageSection, HomepageSectionType } from '../../types';

export const AdminHomepagePage: React.FC = () => {
  const { t } = useTranslation('admin');
  const [sections, setSections] = useState<HomepageSection[]>([]);
  const [editing, setEditing] = useState<HomepageSection | null>(null);
  const [newSection, setNewSection] = useState({
    title: '',
    subtitle: '',
    section_type: 'custom_promo' as HomepageSectionType,
    promoText: '',
    buttonText: 'Shop Now',
    buttonLink: '/products',
  });

  const load = async () => {
    try {
      const data = await shopSettingsService.getHomepageSections(true);
      setSections(data);
    } catch {
      toast.error('Failed to load homepage sections');
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleToggle = async (section: HomepageSection) => {
    try {
      const updated = await shopSettingsService.upsertHomepageSection({
        ...section,
        is_enabled: !section.is_enabled,
      });
      setSections((prev) => prev.map((s) => (s.id === section.id ? updated : s)));
      toast.success(`Section ${updated.is_enabled ? 'enabled' : 'hidden'}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Update failed');
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= sections.length) return;
    const copy = [...sections];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item);

    const reordered = copy.map((s, idx) => ({ ...s, display_order: idx + 1 }));
    setSections(reordered);

    try {
      await Promise.all(
        reordered.map((s) =>
          shopSettingsService.upsertHomepageSection({
            id: s.id,
            section_key: s.section_key,
            title: s.title,
            section_type: s.section_type,
            display_order: s.display_order,
          })
        )
      );
      toast.success('Section order updated');
    } catch {
      toast.error('Failed to reorder sections');
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    try {
      const updated = await shopSettingsService.upsertHomepageSection(editing);
      setSections((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
      setEditing(null);
      toast.success('Section updated');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save section');
    }
  };

  const handleAddCustomSection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSection.title.trim()) return;
    try {
      const created = await shopSettingsService.upsertHomepageSection({
        section_key: `custom-${Date.now()}`,
        title: newSection.title.trim(),
        subtitle: newSection.subtitle.trim(),
        section_type: newSection.section_type,
        content: {
          body: newSection.promoText,
          buttonText: newSection.buttonText,
          buttonLink: newSection.buttonLink,
        },
        display_order: sections.length + 1,
        is_enabled: true,
      });
      setSections((prev) => [...prev, created]);
      setNewSection({
        title: '',
        subtitle: '',
        section_type: 'custom_promo',
        promoText: '',
        buttonText: 'Shop Now',
        buttonLink: '/products',
      });
      toast.success('Homepage section added');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to add section');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await shopSettingsService.deleteHomepageSection(id);
      setSections((prev) => prev.filter((s) => s.id !== id));
      toast.success('Section removed');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete section');
    }
  };

  return (
    <AdminLayout
      title={t('homepage.title')}
      subtitle={t('homepage.subtitle')}
    >
      <div className="space-y-6">
        {/* Existing Sections */}
        <div className="rounded-2xl bg-white border border-[#234B36]/10 p-5 shadow-xs space-y-3">
          <h2 className="font-display text-lg font-semibold text-[#234B36]">
            Active Homepage Layout
          </h2>
          <div className="divide-y divide-gray-100">
            {sections.map((sec, idx) => (
              <div
                key={sec.id}
                className="py-3.5 flex flex-wrap items-center justify-between gap-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-[#F1E8D5] px-2 py-0.5 text-xs font-bold text-[#A47752]">
                      #{sec.display_order}
                    </span>
                    <span className="font-semibold text-sm text-[#26352B]">{sec.title}</span>
                    <span className="text-[11px] rounded-full bg-gray-100 px-2 py-0.5 text-gray-600">
                      {sec.section_type}
                    </span>
                  </div>
                  <p className="text-xs text-[#26352B]/65 mt-0.5 truncate">{sec.subtitle}</p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => handleMove(idx, -1)}
                    className="rounded-lg border border-gray-200 p-1.5 hover:bg-gray-50 disabled:opacity-30"
                    title="Move up"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === sections.length - 1}
                    onClick={() => handleMove(idx, 1)}
                    className="rounded-lg border border-gray-200 p-1.5 hover:bg-gray-50 disabled:opacity-30"
                    title="Move down"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggle(sec)}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium ${
                      sec.is_enabled
                        ? 'bg-[#DCE8D9] text-[#234B36]'
                        : 'bg-gray-100 text-gray-500'
                    }`}
                  >
                    {sec.is_enabled ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                    {sec.is_enabled ? 'Visible' : 'Hidden'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditing(sec)}
                    className="rounded-lg border border-[#234B36]/20 px-2.5 py-1.5 text-xs font-medium text-[#234B36] hover:bg-[#F1E8D5]"
                  >
                    Edit
                  </button>
                  {sec.section_type === 'custom_promo' && (
                    <button
                      type="button"
                      onClick={() => handleDelete(sec.id)}
                      className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Edit Modal / Inline Form */}
        {editing && (
          <form
            onSubmit={handleSaveEdit}
            className="rounded-2xl bg-[#F1E8D5]/60 border border-[#234B36]/20 p-5 space-y-4"
          >
            <h3 className="font-display text-base font-semibold text-[#234B36]">
              Edit Section: {editing.section_key}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">Heading / Title</label>
                <input
                  type="text"
                  required
                  value={editing.title}
                  onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                  className="w-full rounded-xl border border-[#234B36]/20 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Subtitle</label>
                <input
                  type="text"
                  value={editing.subtitle}
                  onChange={(e) => setEditing({ ...editing, subtitle: e.target.value })}
                  className="w-full rounded-xl border border-[#234B36]/20 bg-white px-3 py-2 text-sm"
                />
              </div>
              {editing.section_type === 'hero' && (
                <>
                  <div>
                    <label className="block text-xs font-medium mb-1">Primary Button Text</label>
                    <input
                      type="text"
                      value={String(editing.content?.primaryButtonText || 'Shop Now')}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          content: { ...editing.content, primaryButtonText: e.target.value },
                        })
                      }
                      className="w-full rounded-xl border border-[#234B36]/20 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Primary Button Link</label>
                    <input
                      type="text"
                      value={String(editing.content?.primaryButtonLink || '/products')}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          content: { ...editing.content, primaryButtonLink: e.target.value },
                        })
                      }
                      className="w-full rounded-xl border border-[#234B36]/20 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                </>
              )}
            </div>
            <div className="flex gap-3">
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl bg-[#234B36] px-4 py-2 text-sm font-semibold text-white"
              >
                <Save className="h-4 w-4" />
                Save Section
              </button>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* Add Custom Section */}
        <form
          onSubmit={handleAddCustomSection}
          className="rounded-2xl bg-white border border-[#234B36]/10 p-6 shadow-xs space-y-4"
        >
          <h2 className="font-display text-lg font-semibold text-[#234B36]">
            Add Promotional Homepage Section
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Section Title *</label>
              <input
                type="text"
                required
                value={newSection.title}
                onChange={(e) => setNewSection({ ...newSection, title: e.target.value })}
                placeholder="Weekend Organic Harvest"
                className="w-full rounded-xl border border-[#234B36]/20 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Subtitle</label>
              <input
                type="text"
                value={newSection.subtitle}
                onChange={(e) => setNewSection({ ...newSection, subtitle: e.target.value })}
                placeholder="Freshly stocked every morning"
                className="w-full rounded-xl border border-[#234B36]/20 px-3 py-2 text-sm"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-medium mb-1">Promotional Message</label>
              <textarea
                rows={2}
                value={newSection.promoText}
                onChange={(e) => setNewSection({ ...newSection, promoText: e.target.value })}
                className="w-full rounded-xl border border-[#234B36]/20 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Button Text</label>
              <input
                type="text"
                value={newSection.buttonText}
                onChange={(e) => setNewSection({ ...newSection, buttonText: e.target.value })}
                className="w-full rounded-xl border border-[#234B36]/20 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Button Link</label>
              <input
                type="text"
                value={newSection.buttonLink}
                onChange={(e) => setNewSection({ ...newSection, buttonLink: e.target.value })}
                className="w-full rounded-xl border border-[#234B36]/20 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-[#234B36] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1a3828]"
          >
            <Plus className="h-4 w-4" />
            Add Section to Homepage
          </button>
        </form>
      </div>
    </AdminLayout>
  );
};
