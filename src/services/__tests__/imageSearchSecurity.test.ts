import { describe, expect, it } from 'vitest';
import {
  detectImageFromBytes,
  handleImageImportRequest,
  handleImageSearchRequest,
  isAllowedImageUrl,
  isSafePublicHttpsUrl,
} from '../../../api/_lib/imageSearchCore';

describe('Key-Free Online Image Search & Import Security', () => {
  it('allows only safe public HTTPS URLs from approved providers', () => {
    expect(isSafePublicHttpsUrl('https://live.staticflickr.com/6182/rice.jpg')).toBe(true);
    expect(
      isAllowedImageUrl(
        'https://images.openfoodfacts.org/images/products/1.jpg',
        'openfoodfacts'
      )
    ).toBe(true);
    expect(
      isAllowedImageUrl('https://upload.wikimedia.org/wikipedia/commons/a/ab/Rice.jpg', 'wikimedia')
    ).toBe(true);

    // Block SSRF targets, non-HTTPS, credentials, custom ports, and mismatched hosts
    expect(isAllowedImageUrl('http://upload.wikimedia.org/rice.jpg', 'wikimedia')).toBe(false);
    expect(isSafePublicHttpsUrl('https://127.0.0.1/secret.png')).toBe(false);
    expect(isSafePublicHttpsUrl('https://169.254.169.254/latest/meta-data/')).toBe(false);
    expect(isSafePublicHttpsUrl('https://localhost:8080/image.jpg')).toBe(false);
    expect(isAllowedImageUrl('https://evil.example.com/malicious.jpg', 'wikimedia')).toBe(false);
    expect(isAllowedImageUrl('https://upload.wikimedia.org:8443/photo.jpg', 'wikimedia')).toBe(
      false
    );
  });

  it('detects real image MIME types from binary magic bytes and rejects non-images', () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const webp = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]);
    const html = new TextEncoder().encode('<html><body>not an image</body></html>');

    expect(detectImageFromBytes(jpeg)).toEqual({ mimeType: 'image/jpeg', extension: 'jpg' });
    expect(detectImageFromBytes(png)).toEqual({ mimeType: 'image/png', extension: 'png' });
    expect(detectImageFromBytes(webp)).toEqual({ mimeType: 'image/webp', extension: 'webp' });
    expect(detectImageFromBytes(html)).toBeNull();
  });

  it('rejects unauthenticated search and import requests', async () => {
    const env = {
      SUPABASE_URL: 'https://example.supabase.co',
      SUPABASE_ANON_KEY: 'anon-key',
    };

    const searchRes = await handleImageSearchRequest({
      query: 'Ponni Rice grocery product',
      page: 1,
      env,
    });
    expect(searchRes.status).toBe(401);

    const importRes = await handleImageImportRequest({
      payload: {
        provider: 'openverse',
        imageId: 'b3930752-297a-4a99-bc76-921748b9324c',
        imageUrl: 'https://live.staticflickr.com/3068/2370243789_ffe9c05ec4_b.jpg',
      },
      env,
    });
    expect(importRes.status).toBe(401);
  });
});
