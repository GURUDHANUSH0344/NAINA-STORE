import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Globe, Loader2, Save, Star, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { OnlineImageSearchModal } from '../../components/admin/OnlineImageSearchModal';
import { ImageUploader } from '../../components/common/ImageUploader';
import { categoryService } from '../../services/categoryService';
import { productService } from '../../services/productService';
import { storageService } from '../../services/storageService';
import type { ImportedOnlineImageResult } from '../../services/onlineImageService';
import { slugify } from '../../utils/format';
import { getLocalizedCategoryName } from '../../utils/localize';
import type { Category, ProductImage } from '../../types';

const STANDARD_UNITS = ['kg', 'g', 'litre', 'ml', 'packet', 'piece', 'bottle', 'box', 'dozen'];

export const AdminProductFormPage: React.FC = () => {
  const { t, i18n } = useTranslation(['admin', 'common']);
  const lang = i18n.language || 'en';
  const { id } = useParams<{ id?: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState('');
  const [nameTa, setNameTa] = useState('');
  const [slug, setSlug] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [description, setDescription] = useState('');
  const [descriptionTa, setDescriptionTa] = useState('');
  const [price, setPrice] = useState('');
  const [unit, setUnit] = useState('kg');
  const [customUnit, setCustomUnit] = useState('');
  const [stockQuantity, setStockQuantity] = useState('20');
  const [lowStockThreshold, setLowStockThreshold] = useState('5');
  const [isAvailable, setIsAvailable] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isBestseller, setIsBestseller] = useState(false);
  const [isNewArrival, setIsNewArrival] = useState(true);

  const [existingImages, setExistingImages] = useState<ProductImage[]>([]);
  const [queuedImages, setQueuedImages] = useState<
    Array<{
      publicUrl: string;
      storagePath: string;
      isPrimary: boolean;
      sourceProvider?: string;
      sourceImageId?: string;
      sourceUrl?: string;
      attribution?: string;
      importedAt?: string;
    }>
  >([]);
  const [onlineSearchOpen, setOnlineSearchOpen] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const cats = await categoryService.getCategories(true);
        setCategories(cats);
        if (!isEdit && cats.length > 0) {
          setCategoryId(cats[0].id);
        }

        if (isEdit && id) {
          const prod = await productService.getProductById(id);
          if (!prod) {
            toast.error('Product not found');
            navigate('/admin/products');
            return;
          }
          setName(prod.name);
          setNameTa(prod.name_ta || '');
          setSlug(prod.slug);
          setCategoryId(prod.category_id);
          setDescription(prod.description || '');
          setDescriptionTa(prod.description_ta || '');
          setPrice(String(prod.price));
          if (STANDARD_UNITS.includes(prod.unit)) {
            setUnit(prod.unit);
          } else {
            setUnit('__custom__');
            setCustomUnit(prod.unit);
          }
          setStockQuantity(String(prod.stock_quantity));
          setLowStockThreshold(String(prod.low_stock_threshold));
          setIsAvailable(prod.is_available);
          setIsFeatured(prod.is_featured);
          setIsBestseller(prod.is_bestseller);
          setIsNewArrival(prod.is_new_arrival);
          setExistingImages(prod.images || []);
        }
      } catch {
        toast.error('Failed to load product data');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id, isEdit, navigate]);

  const selectedCategorySlug =
    categories.find((c) => c.id === categoryId)?.slug || 'general';

  const handleUploadedImage = async (res: { publicUrl: string; storagePath: string }) => {
    if (isEdit && id) {
      try {
        const isFirst = existingImages.length === 0;
        const created = await productService.addProductImage({
          productId: id,
          imageUrl: res.publicUrl,
          storagePath: res.storagePath,
          isPrimary: isFirst,
          displayOrder: existingImages.length + 1,
          sourceProvider: 'upload',
        });
        setExistingImages((prev) => [...prev, created]);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to attach image');
      }
    } else {
      setQueuedImages((prev) => [
        ...prev,
        { ...res, isPrimary: prev.length === 0, sourceProvider: 'upload' },
      ]);
    }
  };

  const handleImportedOnlineImage = async (
    res: ImportedOnlineImageResult & { setAsPrimary: boolean }
  ) => {
    if (isEdit && id) {
      const makePrimary = res.setAsPrimary || existingImages.length === 0;
      const created = await productService.addProductImage({
        productId: id,
        imageUrl: res.publicUrl,
        storagePath: res.storagePath,
        isPrimary: makePrimary,
        displayOrder: existingImages.length + 1,
        sourceProvider: res.sourceProvider,
        sourceImageId: res.sourceImageId,
        sourceUrl: res.sourceUrl,
        attribution: res.attribution,
        importedAt: res.importedAt,
      });
      setExistingImages((prev) =>
        makePrimary
          ? [...prev.map((img) => ({ ...img, is_primary: false })), created]
          : [...prev, created]
      );
    } else {
      setQueuedImages((prev) => {
        const makePrimary = res.setAsPrimary || prev.length === 0;
        const base = makePrimary ? prev.map((q) => ({ ...q, isPrimary: false })) : prev;
        return [
          ...base,
          {
            publicUrl: res.publicUrl,
            storagePath: res.storagePath,
            isPrimary: makePrimary,
            sourceProvider: res.sourceProvider,
            sourceImageId: res.sourceImageId,
            sourceUrl: res.sourceUrl,
            attribution: res.attribution,
            importedAt: res.importedAt,
          },
        ];
      });
    }
  };

  const handleSetPrimaryExisting = async (imageId: string) => {
    if (!id) return;
    try {
      await productService.setPrimaryProductImage(id, imageId);
      setExistingImages((prev) =>
        prev.map((img) => ({ ...img, is_primary: img.id === imageId }))
      );
      toast.success('Primary image updated');
    } catch {
      toast.error('Failed to set primary image');
    }
  };

  const handleDeleteExistingImage = async (img: ProductImage) => {
    try {
      await productService.deleteProductImage(img.id);
      await storageService.deleteImage('product-images', img.storage_path).catch(() => {});
      setExistingImages((prev) => prev.filter((i) => i.id !== img.id));
      toast.success('Image deleted');
    } catch {
      toast.error('Failed to delete image');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalUnit = unit === '__custom__' ? customUnit.trim() : unit;
    if (!name.trim() || !categoryId || !finalUnit) {
      toast.error('Please fill product name, category, and measurement unit.');
      return;
    }
    const parsedPrice = Number(price);
    const parsedStock = Number(stockQuantity);
    const parsedThreshold = Number(lowStockThreshold);

    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      toast.error('Please enter a valid non-negative price.');
      return;
    }
    if (!Number.isFinite(parsedStock) || parsedStock < 0) {
      toast.error('Stock quantity cannot be negative.');
      return;
    }

    setSaving(true);
    try {
      const saved = await productService.saveProduct({
        id: isEdit ? id : undefined,
        category_id: categoryId,
        name: name.trim(),
        name_ta: nameTa.trim(),
        slug: slug.trim() || slugify(name),
        description: description.trim(),
        description_ta: descriptionTa.trim(),
        price: parsedPrice,
        unit: finalUnit,
        stock_quantity: parsedStock,
        low_stock_threshold: Number.isFinite(parsedThreshold) ? parsedThreshold : 5,
        is_available: isAvailable,
        is_featured: isFeatured,
        is_bestseller: isBestseller,
        is_new_arrival: isNewArrival,
      });

      if (!isEdit && queuedImages.length > 0) {
        await Promise.all(
          queuedImages.map((img, idx) =>
            productService.addProductImage({
              productId: saved.id,
              imageUrl: img.publicUrl,
              storagePath: img.storagePath,
              isPrimary: img.isPrimary,
              displayOrder: idx + 1,
              sourceProvider: img.sourceProvider,
              sourceImageId: img.sourceImageId,
              sourceUrl: img.sourceUrl,
              attribution: img.attribution,
              importedAt: img.importedAt,
            })
          )
        );
      }

      if (saved._missingTamilColumns && (nameTa.trim() || descriptionTa.trim())) {
        toast.warning(
          'Product saved, but Tamil columns are not yet in Supabase. Run supabase/migrations/003_bilingual_en_ta.sql in Supabase SQL Editor to store custom Tamil names/descriptions.'
        );
      } else {
        toast.success(isEdit ? 'Product updated successfully!' : 'Product published to store!');
      }
      navigate('/admin/products');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save product');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout
      title={isEdit ? t('admin:products.editTitle') : t('admin:products.addTitle')}
      subtitle={t('admin:products.formSubtitle')}
    >
      <div className="space-y-6">
        <button
          type="button"
          onClick={() => navigate('/admin/products')}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#234B36] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          {t('admin:products.backToProducts')}
        </button>

        {loading ? (
          <div className="rounded-2xl bg-white p-10 text-center text-sm text-[#26352B]/65">
            {t('common:actions.loading')}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <section className="rounded-2xl bg-white p-6 border border-[#234B36]/10 shadow-xs space-y-4">
                <h2 className="font-display text-lg font-semibold text-[#234B36]">
                  {t('admin:products.detailsHeading')}
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      {t('admin:products.nameEn')}
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (!isEdit) setSlug(slugify(e.target.value));
                      }}
                      placeholder="Ponni Boiled Rice"
                      className="w-full rounded-xl border border-[#234B36]/20 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      {t('admin:products.nameTa')}
                    </label>
                    <input
                      type="text"
                      value={nameTa}
                      onChange={(e) => setNameTa(e.target.value)}
                      placeholder="பொன்னி புழுங்கல் அரிசி"
                      className="w-full rounded-xl border border-[#234B36]/20 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      {t('admin:products.slug')}
                    </label>
                    <input
                      type="text"
                      required
                      value={slug}
                      onChange={(e) => setSlug(slugify(e.target.value))}
                      className="w-full rounded-xl border border-[#234B36]/20 px-3 py-2 text-sm font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      {t('admin:products.category')}
                    </label>
                    <select
                      required
                      value={categoryId}
                      onChange={(e) => setCategoryId(e.target.value)}
                      className="w-full rounded-xl border border-[#234B36]/20 px-3 py-2 text-sm"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {getLocalizedCategoryName(c, lang)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      {t('admin:products.price')}
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      placeholder="70"
                      className="w-full rounded-xl border border-[#234B36]/20 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      {t('admin:products.unit')}
                    </label>
                    <select
                      value={unit}
                      onChange={(e) => setUnit(e.target.value)}
                      className="w-full rounded-xl border border-[#234B36]/20 px-3 py-2 text-sm"
                    >
                      {STANDARD_UNITS.map((u) => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                      <option value="__custom__">{t('admin:products.customUnitOption')}</option>
                    </select>
                  </div>
                  {unit === '__custom__' && (
                    <div>
                      <label className="block text-xs font-medium mb-1">
                        {t('admin:products.customUnitName')}
                      </label>
                      <input
                        type="text"
                        required
                        value={customUnit}
                        onChange={(e) => setCustomUnit(e.target.value)}
                        placeholder="e.g. bunch, jar, tray"
                        className="w-full rounded-xl border border-[#234B36]/20 px-3 py-2 text-sm"
                      />
                    </div>
                  )}
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      {t('admin:products.stockQuantity')}
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      value={stockQuantity}
                      onChange={(e) => setStockQuantity(e.target.value)}
                      className="w-full rounded-xl border border-[#234B36]/20 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      {t('admin:products.lowStockThreshold')}
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={lowStockThreshold}
                      onChange={(e) => setLowStockThreshold(e.target.value)}
                      className="w-full rounded-xl border border-[#234B36]/20 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      {t('admin:products.descEn')}
                    </label>
                    <textarea
                      rows={3}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Freshly sourced, hygienically packed..."
                      className="w-full rounded-xl border border-[#234B36]/20 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      {t('admin:products.descTa')}
                    </label>
                    <textarea
                      rows={3}
                      value={descriptionTa}
                      onChange={(e) => setDescriptionTa(e.target.value)}
                      placeholder="சுத்தமாகவும் தரமாகவும் பேக் செய்யப்பட்டது..."
                      className="w-full rounded-xl border border-[#234B36]/20 px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              </section>

              <section className="rounded-2xl bg-white p-5 sm:p-6 border border-[#234B36]/10 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-[#234B36]">
                      {t('admin:products.imagesHeading')}
                    </h2>
                    <p className="text-xs text-[#26352B]/65">
                      {t('admin:products.imagesSubtitle')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOnlineSearchOpen(true)}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#234B36] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#1a3828] shadow-xs transition"
                  >
                    <Globe className="h-4 w-4 text-[#F1E8D5]" />
                    {t('admin:products.searchOnline')}
                  </button>
                </div>

                <ImageUploader
                  bucket="product-images"
                  folder={selectedCategorySlug}
                  label="Or upload from Gallery / Capture from Camera"
                  onUploaded={handleUploadedImage}
                />

                {/* Existing images in Edit mode */}
                {existingImages.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
                    {existingImages.map((img) => (
                      <div
                        key={img.id}
                        className={`rounded-xl border p-2 space-y-2 ${
                          img.is_primary ? 'border-[#234B36] bg-[#DCE8D9]/30' : 'border-gray-200'
                        }`}
                      >
                        <img
                          src={img.image_url}
                          alt="Product"
                          className="h-28 w-full object-cover rounded-lg"
                        />
                        <div className="flex items-center justify-between gap-1">
                          <button
                            type="button"
                            onClick={() => handleSetPrimaryExisting(img.id)}
                            className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                              img.is_primary ? 'text-[#234B36]' : 'text-gray-500 hover:text-[#234B36]'
                            }`}
                          >
                            <Star className="h-3.5 w-3.5" />
                            {img.is_primary ? 'Primary' : 'Set Primary'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteExistingImage(img)}
                            className="text-red-600 p-1 hover:bg-red-50 rounded"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Queued images in Add mode */}
                {queuedImages.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
                    {queuedImages.map((img, idx) => (
                      <div
                        key={img.storagePath}
                        className={`rounded-xl border p-2 space-y-2 ${
                          img.isPrimary ? 'border-[#234B36] bg-[#DCE8D9]/30' : 'border-gray-200'
                        }`}
                      >
                        <div className="relative">
                          <img
                            src={img.publicUrl}
                            alt="Uploaded"
                            className="h-28 w-full object-cover rounded-lg"
                          />
                          {img.sourceProvider && img.sourceProvider !== 'upload' && (
                            <span className="absolute top-1.5 left-1.5 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-[#234B36]">
                              {img.sourceProvider}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center justify-between">
                          <button
                            type="button"
                            onClick={() =>
                              setQueuedImages((prev) =>
                                prev.map((q, i) => ({ ...q, isPrimary: i === idx }))
                              )
                            }
                            className="text-[11px] font-semibold text-[#234B36]"
                          >
                            {img.isPrimary ? '★ Primary' : 'Make Primary'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              void storageService.deleteImage('product-images', img.storagePath).catch(() => {});
                              setQueuedImages((prev) => {
                                const next = prev.filter((_, i) => i !== idx);
                                if (img.isPrimary && next.length > 0 && !next.some((n) => n.isPrimary)) {
                                  next[0] = { ...next[0], isPrimary: true };
                                }
                                return next;
                              });
                            }}
                            className="text-red-600 p-1 hover:bg-red-50 rounded"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>

            {/* Right Sidebar Flags */}
            <div className="space-y-6">
              <section className="rounded-2xl bg-white p-6 border border-[#234B36]/10 shadow-xs space-y-3">
                <h2 className="font-display text-lg font-semibold text-[#234B36]">
                  {t('admin:products.visibilityHeading')}
                </h2>

                {[
                  [t('admin:products.availableForPurchase'), isAvailable, setIsAvailable],
                  [t('admin:products.featuredProduct'), isFeatured, setIsFeatured],
                  [t('admin:products.bestSeller'), isBestseller, setIsBestseller],
                  [t('admin:products.newArrival'), isNewArrival, setIsNewArrival],
                ].map(([label, val, setter]) => (
                  <label
                    key={String(label)}
                    className="flex items-center justify-between rounded-xl border border-gray-100 p-3 cursor-pointer hover:bg-[#F1E8D5]/40"
                  >
                    <span className="text-sm font-medium">{String(label)}</span>
                    <input
                      type="checkbox"
                      checked={Boolean(val)}
                      onChange={(e) =>
                        (setter as React.Dispatch<React.SetStateAction<boolean>>)(e.target.checked)
                      }
                      className="h-4 w-4 accent-[#234B36]"
                    />
                  </label>
                ))}

                <button
                  type="submit"
                  disabled={saving}
                  className="mt-4 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#234B36] py-3 text-sm font-semibold text-white hover:bg-[#1a3828] disabled:opacity-60"
                >
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  {saving
                    ? t('admin:products.saving')
                    : isEdit
                    ? t('admin:products.updateProduct')
                    : t('admin:products.publishProduct')}
                </button>
              </section>
            </div>
          </form>
        )}
      </div>

      <OnlineImageSearchModal
        open={onlineSearchOpen}
        onClose={() => setOnlineSearchOpen(false)}
        initialQuery={name}
        categorySlug={selectedCategorySlug}
        onImported={handleImportedOnlineImage}
      />
    </AdminLayout>
  );
};
