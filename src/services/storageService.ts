import { assertSupabaseConfigured, supabase } from '../lib/supabase';
import { compressImageFile } from '../utils/format';

export type StorageBucket =
  | 'shop-assets'
  | 'product-images'
  | 'category-images'
  | 'promotional-banners';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/svg+xml',
  'image/x-icon',
]);

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5MB

export interface UploadedFileResult {
  publicUrl: string;
  storagePath: string;
}

export const storageService = {
  async uploadImage(
    bucket: StorageBucket,
    folder: string,
    file: File
  ): Promise<UploadedFileResult> {
    assertSupabaseConfigured();

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      throw new Error('Unsupported image format. Please upload JPG, PNG, WebP, GIF, or SVG.');
    }

    const processed = await compressImageFile(file);
    if (processed.size > MAX_FILE_BYTES) {
      throw new Error('Image file size must be 5 MB or smaller.');
    }

    const ext = processed.name.split('.').pop()?.toLowerCase() || 'jpg';
    const cleanFolder = folder.replace(/^\/+|\/+$/g, '');
    const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const storagePath = cleanFolder ? `${cleanFolder}/${uniqueName}` : uniqueName;

    const { error: uploadError } = await supabase.storage
      .from(bucket)
      .upload(storagePath, processed, {
        cacheControl: '3600',
        upsert: false,
        contentType: processed.type,
      });

    if (uploadError) throw uploadError;

    const { data } = supabase.storage.from(bucket).getPublicUrl(storagePath);
    return {
      publicUrl: data.publicUrl,
      storagePath,
    };
  },

  async deleteImage(bucket: StorageBucket, storagePath: string): Promise<void> {
    if (!storagePath) return;
    assertSupabaseConfigured();
    const { error } = await supabase.storage.from(bucket).remove([storagePath]);
    if (error) throw error;
  },
};
