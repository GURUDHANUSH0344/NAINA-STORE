import React, { useEffect, useState } from 'react';
import { Trash2, Star } from 'lucide-react';
import { toast } from 'sonner';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { ImageUploader } from '../../components/common/ImageUploader';
import { productService } from '../../services/productService';
import { storageService } from '../../services/storageService';
import type { Product, ProductImage } from '../../types';

export const AdminImagesPage: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProductId, setSelectedProductId] = useState('');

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

  return (
    <AdminLayout
      title="Image Management"
      subtitle="Upload, replace, or remove product photos via gallery or camera"
    >
      <div className="space-y-6">
        <div className="rounded-2xl bg-white p-6 border border-[#234B36]/10 shadow-xs space-y-4">
          <div className="max-w-md">
            <label className="block text-sm font-medium mb-1">Select Product</label>
            <select
              value={selectedProductId}
              onChange={(e) => setSelectedProductId(e.target.value)}
              className="w-full rounded-xl border border-[#234B36]/20 px-3 py-2.5 text-sm"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.images?.length || 0} images)
                </option>
              ))}
            </select>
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
    </AdminLayout>
  );
};
