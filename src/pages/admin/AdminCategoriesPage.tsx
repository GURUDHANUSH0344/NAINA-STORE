import React, { useEffect, useState } from 'react';
import { Edit2, Plus, Save, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { ImageUploader } from '../../components/common/ImageUploader';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { categoryService } from '../../services/categoryService';
import { slugify } from '../../utils/format';
import { getLocalizedCategoryName } from '../../utils/localize';
import { CATEGORY_ICON_OPTIONS, getCategoryIcon } from '../../utils/icons';
import type { Category } from '../../types';

const emptyCategory = {
  id: '',
  name: '',
  name_ta: '',
  slug: '',
  description: '',
  description_ta: '',
  image_url: '',
  image_path: '',
  icon_name: 'ShoppingBasket',
  display_order: 0,
  is_active: true,
};

export const AdminCategoriesPage: React.FC = () => {
  const { t, i18n } = useTranslation(['admin', 'common']);
  const lang = i18n.language || 'en';

  const [categories, setCategories] = useState<Category[]>([]);
  const [form, setForm] = useState(emptyCategory);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadCategories = async () => {
    try {
      const data = await categoryService.getCategories(true);
      setCategories(data);
    } catch {
      toast.error('Failed to load categories');
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const openCreate = () => {
    setForm({ ...emptyCategory, display_order: categories.length + 1 });
    setShowForm(true);
  };

  const openEdit = (cat: Category) => {
    setForm({
      id: cat.id,
      name: cat.name,
      name_ta: cat.name_ta || '',
      slug: cat.slug,
      description: cat.description || '',
      description_ta: cat.description_ta || '',
      image_url: cat.image_url || '',
      image_path: cat.image_path || '',
      icon_name: cat.icon_name || 'ShoppingBasket',
      display_order: cat.display_order,
      is_active: cat.is_active,
    });
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error('Category name is required');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        id: form.id || undefined,
        name: form.name.trim(),
        name_ta: form.name_ta.trim(),
        description_ta: form.description_ta.trim(),
        slug: form.slug.trim() || slugify(form.name),
      };
      await categoryService.saveCategory(payload);
      toast.success(form.id ? 'Category updated' : 'Category added');
      setShowForm(false);
      await loadCategories();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save category');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await categoryService.deleteCategory(deleteTarget.id);
      toast.success(`Category "${deleteTarget.name}" deleted`);
      setDeleteTarget(null);
      await loadCategories();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to delete category');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AdminLayout
      title={t('admin:categories.title')}
      subtitle={t('admin:categories.subtitle')}
    >
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <p className="text-sm text-[#26352B]/70">
            {t('admin:categories.totalCount', { count: categories.length })}
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-xl bg-[#234B36] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1a3828]"
          >
            <Plus className="h-4 w-4" />
            {t('admin:categories.addCategory')}
          </button>
        </div>

        {showForm && (
          <form
            onSubmit={handleSave}
            className="rounded-2xl bg-white border border-[#234B36]/20 p-5 sm:p-6 shadow-sm space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-[#234B36]">
                {form.id ? t('admin:categories.editCategory') : t('admin:categories.addNewCategory')}
              </h2>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-lg p-1 hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">
                  {t('admin:categories.nameEn')}
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      name: e.target.value,
                      slug: form.id ? form.slug : slugify(e.target.value),
                    })
                  }
                  placeholder="Fresh Vegetables"
                  className="w-full rounded-xl border border-[#234B36]/20 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">
                  {t('admin:categories.nameTa')}
                </label>
                <input
                  type="text"
                  value={form.name_ta}
                  onChange={(e) => setForm({ ...form, name_ta: e.target.value })}
                  placeholder="புதிய காய்கறிகள்"
                  className="w-full rounded-xl border border-[#234B36]/20 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">
                  {t('admin:categories.slug')}
                </label>
                <input
                  type="text"
                  required
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: slugify(e.target.value) })}
                  className="w-full rounded-xl border border-[#234B36]/20 px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">
                  {t('admin:categories.displayOrder')}
                </label>
                <input
                  type="number"
                  value={form.display_order}
                  onChange={(e) =>
                    setForm({ ...form, display_order: parseInt(e.target.value, 10) || 0 })
                  }
                  className="w-full rounded-xl border border-[#234B36]/20 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">
                  {t('admin:categories.descEn')}
                </label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full rounded-xl border border-[#234B36]/20 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">
                  {t('admin:categories.descTa')}
                </label>
                <textarea
                  rows={2}
                  value={form.description_ta}
                  onChange={(e) => setForm({ ...form, description_ta: e.target.value })}
                  className="w-full rounded-xl border border-[#234B36]/20 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">
                  {t('admin:categories.icon')}
                </label>
                <select
                  value={form.icon_name}
                  onChange={(e) => setForm({ ...form, icon_name: e.target.value })}
                  className="w-full rounded-xl border border-[#234B36]/20 px-3 py-2 text-sm"
                >
                  {CATEGORY_ICON_OPTIONS.map((icon) => (
                    <option key={icon} value={icon}>
                      {icon}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <ImageUploader
              bucket="category-images"
              folder={form.slug || 'general'}
              currentUrl={form.image_url}
              label="Category Image"
              onUploaded={(res) =>
                setForm((prev) => ({
                  ...prev,
                  image_url: res.publicUrl,
                  image_path: res.storagePath,
                }))
              }
              onRemove={() => setForm((prev) => ({ ...prev, image_url: '', image_path: '' }))}
            />

            <label className="flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                className="h-4 w-4 accent-[#234B36]"
              />
              {t('admin:categories.active')}
            </label>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-xl border border-gray-200 px-4 py-2 text-sm"
              >
                {t('common:actions.cancel')}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-[#234B36] px-5 py-2 text-sm font-semibold text-white"
              >
                <Save className="h-4 w-4" />
                {saving ? t('admin:products.saving') : t('admin:categories.saveCategory')}
              </button>
            </div>
          </form>
        )}

        {/* Categories Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.map((cat) => {
            const Icon = getCategoryIcon(cat.icon_name);
            const displayName = getLocalizedCategoryName(cat, lang);
            return (
              <div
                key={cat.id}
                className="rounded-2xl bg-white border border-[#234B36]/10 p-4 flex items-start gap-3 shadow-xs"
              >
                {cat.image_url ? (
                  <img
                    src={cat.image_url}
                    alt={displayName}
                    className="h-14 w-14 rounded-xl object-cover shrink-0 bg-[#F1E8D5]"
                  />
                ) : (
                  <div className="h-14 w-14 rounded-xl bg-[#DCE8D9] text-[#234B36] flex items-center justify-center shrink-0">
                    <Icon className="h-6 w-6" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-semibold text-sm text-[#26352B] truncate">{displayName}</h3>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${
                        cat.is_active
                          ? 'bg-[#DCE8D9] text-[#234B36]'
                          : 'bg-gray-100 text-gray-500'
                      }`}
                    >
                      {cat.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <p className="text-xs text-[#A47752] mt-0.5">
                    #{cat.display_order} · {cat.product_count ?? 0}
                  </p>
                  <div className="mt-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(cat)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#234B36]/20 px-2.5 py-1 text-xs font-medium text-[#234B36] hover:bg-[#F1E8D5]"
                    >
                      <Edit2 className="h-3 w-3" />
                      {t('common:actions.edit')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(cat)}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-3 w-3" />
                      {t('common:actions.delete')}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={t('admin:categories.deleteConfirmTitle')}
        description={deleteTarget ? deleteTarget.name : ''}
        confirmLabel={t('common:actions.delete')}
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AdminLayout>
  );
};
