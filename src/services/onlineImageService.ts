import { assertSupabaseConfigured, supabase } from '../lib/supabase';
import type { ImageSourceProvider } from '../types';

export type OnlineSearchProviderFilter =
  | 'all'
  | 'openverse'
  | 'wikimedia'
  | 'openfoodfacts';

export interface OnlineImageCandidate {
  id: string;
  provider: Exclude<ImageSourceProvider, 'upload' | 'camera'>;
  providerLabel: string;
  title: string;
  previewUrl: string;
  importUrl: string;
  sourcePageUrl: string;
  attribution: string;
  license: string;
  width: number;
  height: number;
  mimeType?: string;
}

export interface OnlineProviderStatus {
  id: Exclude<ImageSourceProvider, 'upload' | 'camera'>;
  label: string;
  configured: boolean;
}

export interface OnlineSearchResponse {
  query: string;
  page: number;
  hasMore: boolean;
  results: OnlineImageCandidate[];
  providers: OnlineProviderStatus[];
  warnings: string[];
}

export interface ImportedOnlineImageResult {
  publicUrl: string;
  storagePath: string;
  sourceProvider: string;
  sourceImageId: string;
  sourceUrl: string;
  attribution: string;
  importedAt: string;
  mimeType: string;
  sizeBytes: number;
}

async function getAdminAccessToken(): Promise<string> {
  assertSupabaseConfigured();
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) {
    throw new Error('Admin session expired. Please sign in again.');
  }
  return token;
}

export const onlineImageService = {
  async search(
    query: string,
    provider: OnlineSearchProviderFilter = 'all',
    page = 1
  ): Promise<OnlineSearchResponse> {
    const token = await getAdminAccessToken();
    const res = await fetch(
      `/api/image-search?q=${encodeURIComponent(query.trim())}&provider=${encodeURIComponent(
        provider
      )}&page=${encodeURIComponent(String(page))}`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const payload = (await res.json().catch(() => ({}))) as Partial<OnlineSearchResponse> & {
      error?: string;
    };

    if (!res.ok) {
      throw new Error(payload.error || `Image search failed (${res.status})`);
    }

    return {
      query: payload.query || query,
      page: payload.page || page,
      hasMore: Boolean(payload.hasMore),
      results: payload.results || [],
      providers: payload.providers || [],
      warnings: payload.warnings || [],
    };
  },

  async importImage(params: {
    candidate: OnlineImageCandidate;
    categorySlug?: string;
  }): Promise<ImportedOnlineImageResult> {
    const token = await getAdminAccessToken();
    const res = await fetch('/api/image-import', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        provider: params.candidate.provider,
        imageId: params.candidate.id,
        imageUrl: params.candidate.importUrl,
        sourcePageUrl: params.candidate.sourcePageUrl,
        attribution: params.candidate.attribution,
        categorySlug: params.categorySlug || 'general',
      }),
    });

    const payload = (await res.json().catch(() => ({}))) as Partial<ImportedOnlineImageResult> & {
      error?: string;
    };

    if (!res.ok || !payload.publicUrl || !payload.storagePath) {
      throw new Error(payload.error || `Image import failed (${res.status})`);
    }

    return payload as ImportedOnlineImageResult;
  },
};
