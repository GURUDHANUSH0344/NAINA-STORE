import React, { useEffect, useState } from 'react';
import { Globe, Star, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { OnlineImageSearchModal } from '../../components/admin/OnlineImageSearchModal';
import { ImageUploader } from '../../components/common/ImageUploader';
import { productService } from '../../services/productService';
import { storageService } from '../../services/storageService';
import type { ImportedOnlineImageResult } from '../../services/onlineImageService';
import { getLocalizedProductName } from '../../utils/localize';
import type { Product, ProductImage } from '../../types';

export const AdminImagesPage: React.FC = () => {
  const { t, i18n } = useTranslation('admin');
  const lang = i18n.language || 'en';
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [onlineSearchOpen, setOnlineSearchOpen] = useState(false);

  const load = async () => {
    try {
      const res = await productService.getProducts({ includeUnavailable: true, pageSize: 200 });
      setProducts(res.products);
      if (!selectedProductId && res.products.length > 0) {
        setSelectedProductId(res.products[0].id);
      }
    } catch {
      toast.error('Failed to load product images');
    }
  };

  useEffect(() => {
    load();
  }, []);

  const selectedProduct = products.find((p) => p.id === selectedProductId);

  const handleUpload = async (res: { publicUrl: string; storagePath: string }) => {
    if (!selectedProduct) return;
    try {
      await productService.addProductImage({
        productId: selectedProduct.id,
        imageUrl: res.publicUrl,
        storagePath: res.storagePath,
        isPrimary: !selectedProduct.images || selectedProduct.images.length === 0,
        displayOrder: (selectedProduct.images?.length || 0) + 1,
      });
      await load();
      toast.success('Image attached to product');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save image');
    }
  };

  const handleDelete = async (img: ProductImage) => {
    try {
      await productService.deleteProductImage(img.id);
      await storageService.deleteImage('product-images', img.storage_path).catch(() => {});
      await load();
      toast.success('Image removed');
    } catch {
      toast.error('Failed to remove image');
    }
  };

  const handleOnlineImported = async (
    res: ImportedOnlineImageResult & { setAsPrimary: boolean }
  ) => {
    if (!selectedProduct) return;
    await productService.addProductImage({
      productId: selectedProduct.id,
      imageUrl: res.publicUrl,
      storagePath: res.storagePath,
      isPrimary: res.setAsPrimary || !selectedProduct.images || selectedProduct.images.length === 0,
      displayOrder: (selectedProduct.images?.length || 0) + 1,
      sourceProvider: res.sourceProvider,
      sourceImageId: res.sourceImageId,
      sourceUrl: res.sourceUrl,
      attribution: res.attribution,
      importedAt: res.importedAt,
    });
    await load();
  };

  return (
    <AdminLayout
      title={t('images.title')}
      subtitle={t('images.subtitle')}
    >
      <div className="space-y-6">
        <div className="rounded-2xl bg-white p-5 sm:p-6 border border-[#234B36]/10 shadow-xs space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="w-full max-w-md">
              <label className="block text-sm font-medium mb-1">Select Product</label>
              <select
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(e.target.value)}
                className="w-full rounded-xl border border-[#234B36]/20 px-3 py-2.5 text-sm"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {getLocalizedProductName(p, lang)} ({p.images?.length || 0})
                  </option>
                ))}
              </select>
            </div>

            {selectedProduct && (
              <button
                type="button"
                onClick={() => setOnlineSearchOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-[#234B36] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#1a3828] transition"
              >
                <Globe className="h-4 w-4 text-[#F1E8D5]" />
                {t('products.searchOnline')}
              </button>
            )}
          </div>

          {selectedProduct ? (
            <>
              <ImageUploader
                bucket="product-images"
                folder={selectedProduct.category?.slug || 'general'}
                label={`Upload photo for ${selectedProduct.name}`}
                onUploaded={handleUpload}
              />

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4">
                {(selectedProduct.images || []).map((img) => (
                  <div
                    key={img.id}
                    className={`rounded-xl border p-2 space-y-2 ${
                      img.is_primary ? 'border-[#234B36] bg-[#DCE8D9]/30' : 'border-gray-200'
                    }`}
                  >
                    <img
                      src={img.image_url}
                      alt={selectedProduct.name}
                      className="h-32 w-full object-cover rounded-lg"
                    />
                    <div className="flex items-center justify-between text-xs">
                      <button
                        type="button"
                        onClick={async () => {
                          await productService.setPrimaryProductImage(selectedProduct.id, img.id);
                          await load();
                        }}
                        className="inline-flex items-center gap-1 font-medium text-[#234B36]"
                      >
                        <Star className="h-3.5 w-3.5" />
                        {img.is_primary ? 'Primary' : 'Set Primary'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(img)}
                        className="text-red-600 p-1"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="text-sm text-[#26352B]/65">Add a product first to manage its images.</p>
          )}
        </div>
      </div>

      {selectedProduct && (
        <OnlineImageSearchModal
          open={onlineSearchOpen}
          onClose={() => setOnlineSearchOpen(false)}
          initialQuery={selectedProduct.name}
          categorySlug={selectedProduct.category?.slug || 'general'}
          onImported={handleOnlineImported}
        />
      )}
    </AdminLayout>
  );
};
