export type ProviderId = 'openverse' | 'wikimedia' | 'openfoodfacts';
export type SearchProviderFilter = 'all' | ProviderId;

export interface ServerEnv {
  SUPABASE_URL?: string;
  VITE_SUPABASE_URL?: string;
  SUPABASE_ANON_KEY?: string;
  VITE_SUPABASE_ANON_KEY?: string;
}

export interface OnlineImageResult {
  id: string;
  provider: ProviderId;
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

export interface ProviderStatus {
  id: ProviderId;
  label: string;
  configured: boolean;
}

export interface ImportImagePayload {
  provider: ProviderId;
  imageId: string;
  imageUrl: string;
  sourcePageUrl?: string;
  attribution?: string;
  categorySlug?: string;
}

export interface ImportImageResult {
  publicUrl: string;
  storagePath: string;
  sourceProvider: ProviderId;
  sourceImageId: string;
  sourceUrl: string;
  attribution: string;
  importedAt: string;
  mimeType: string;
  sizeBytes: number;
}

export interface HandlerResponse {
  status: number;
  body: Record<string, unknown>;
  headers?: Record<string, string>;
}

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB (matches Supabase Storage bucket limit)
const FETCH_TIMEOUT_MS = 10000;
const IMPORT_TIMEOUT_MS = 14000;
const USER_AGENT = 'NainaStoreAdmin/1.0 (+https://naina-store.vercel.app)';
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const STRICT_HOSTS_BY_PROVIDER: Record<'wikimedia' | 'openfoodfacts', string[]> = {
  openfoodfacts: ['images.openfoodfacts.org', 'static.openfoodfacts.org'],
  wikimedia: ['upload.wikimedia.org'],
};

// Sliding window rate limiter per admin user & action
const rateBuckets = new Map<string, number[]>();

function checkRateLimit(key: string, maxRequests: number, windowMs: number): number | null {
  const now = Date.now();
  const prev = (rateBuckets.get(key) || []).filter((ts) => now - ts < windowMs);
  if (prev.length >= maxRequests) {
    const oldest = prev[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
    rateBuckets.set(key, prev);
    return retryAfterSec;
  }
  prev.push(now);
  rateBuckets.set(key, prev);
  return null;
}

export function resolveSupabaseConfig(env: ServerEnv): {
  supabaseUrl: string;
  supabaseAnonKey: string;
} | null {
  const supabaseUrl = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const supabaseAnonKey = (env.SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY || '').trim();
  if (!supabaseUrl || !supabaseAnonKey) return null;
  return { supabaseUrl, supabaseAnonKey };
}

export function isSafePublicHttpsUrl(rawUrl: string): boolean {
  if (!rawUrl || rawUrl.length > 2048) return false;
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return false;
  }

  if (parsed.protocol !== 'https:') return false;
  if (parsed.username || parsed.password) return false;
  if (parsed.port && parsed.port !== '443') return false;

  const host = parsed.hostname.toLowerCase();
  // Block localhost, private/link-local/metadata IPs, and internal host suffixes (SSRF defense)
  if (
    host === 'localhost' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.arpa') ||
    /^\d+\.\d+\.\d+\.\d+$/.test(host) ||
    host.includes(':')
  ) {
    return false;
  }
  return true;
}

export function isAllowedImageUrl(rawUrl: string, provider: ProviderId): boolean {
  if (!isSafePublicHttpsUrl(rawUrl)) return false;
  const host = new URL(rawUrl).hostname.toLowerCase();

  if (provider === 'openverse') {
    // Openverse API verifies exact image URLs server-side or serves thumbs directly from api.openverse.org
    return true;
  }

  const allowed = STRICT_HOSTS_BY_PROVIDER[provider] || [];
  return allowed.includes(host);
}

export function detectImageFromBytes(
  bytes: Uint8Array
): { mimeType: string; extension: string } | null {
  if (bytes.length < 12) return null;

  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { mimeType: 'image/jpeg', extension: 'jpg' };
  }
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return { mimeType: 'image/png', extension: 'png' };
  }
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { mimeType: 'image/webp', extension: 'webp' };
  }
  if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38) {
    return { mimeType: 'image/gif', extension: 'gif' };
  }

  return null;
}

export async function verifyAdminToken(
  authHeader: string | undefined,
  env: ServerEnv
): Promise<
  | {
      ok: true;
      userId: string;
      email: string;
      token: string;
      supabaseUrl: string;
      supabaseAnonKey: string;
    }
  | { ok: false; status: number; error: string }
> {
  const cfg = resolveSupabaseConfig(env);
  if (!cfg) {
    return { ok: false, status: 500, error: 'Supabase server configuration is missing.' };
  }

  const raw = (authHeader || '').trim();
  const token = raw.toLowerCase().startsWith('bearer ') ? raw.slice(7).trim() : '';
  if (!token) {
    return { ok: false, status: 401, error: 'Administrator authentication is required.' };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const userRes = await fetch(`${cfg.supabaseUrl}/auth/v1/user`, {
      headers: {
        apikey: cfg.supabaseAnonKey,
        Authorization: `Bearer ${token}`,
      },
      signal: controller.signal,
    });

    if (!userRes.ok) {
      return { ok: false, status: 401, error: 'Session expired or invalid. Please log in again.' };
    }

    const userJson = (await userRes.json()) as { id?: string; email?: string };
    if (!userJson?.id) {
      return { ok: false, status: 401, error: 'Invalid user session.' };
    }

    const profRes = await fetch(
      `${cfg.supabaseUrl}/rest/v1/profiles?id=eq.${encodeURIComponent(userJson.id)}&select=role,is_active`,
      {
        headers: {
          apikey: cfg.supabaseAnonKey,
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
        signal: controller.signal,
      }
    );

    if (!profRes.ok) {
      return { ok: false, status: 403, error: 'Unable to verify administrator privileges.' };
    }

    const rows = (await profRes.json()) as Array<{ role?: string; is_active?: boolean }>;
    const profile = rows?.[0];
    if (!profile || profile.role !== 'admin' || !profile.is_active) {
      return { ok: false, status: 403, error: 'Access denied: administrator role required.' };
    }

    return {
      ok: true,
      userId: userJson.id,
      email: userJson.email || '',
      token,
      supabaseUrl: cfg.supabaseUrl,
      supabaseAnonKey: cfg.supabaseAnonKey,
    };
  } catch {
    return { ok: false, status: 502, error: 'Unable to verify admin session with Supabase.' };
  } finally {
    clearTimeout(timer);
  }
}

async function fetchJsonWithTimeout<T>(url: string, headers: Record<string, string> = {}): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'application/json',
        ...headers,
      },
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`Provider returned HTTP ${res.status}`);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

function formatOpenverseLicense(license?: string, version?: string): string {
  if (!license) return 'Creative Commons';
  const upper = license.toUpperCase();
  if (upper === 'CC0') return 'CC0 (Public Domain Dedication)';
  if (upper === 'PDM') return 'Public Domain Mark';
  return version ? `CC ${upper} ${version}` : `CC ${upper}`;
}

async function searchOpenverse(
  query: string,
  page: number
): Promise<{ items: OnlineImageResult[]; hasMore: boolean }> {
  const url = `https://api.openverse.org/v1/images/?q=${encodeURIComponent(
    query
  )}&page=${page}&page_size=10&license_type=commercial`;

  const data = await fetchJsonWithTimeout<{
    page_count?: number;
    results?: Array<{
      id?: string;
      title?: string;
      creator?: string;
      license?: string;
      license_version?: string;
      source?: string;
      url?: string;
      thumbnail?: string;
      foreign_landing_url?: string;
      width?: number;
      height?: number;
    }>;
  }>(url);

  const results: OnlineImageResult[] = [];
  for (const item of data.results || []) {
    if (!item.id || !UUID_REGEX.test(item.id)) continue;
    const rawUrl = (item.url || '').replace(/^http:\/\//i, 'https://');
    const thumbUrl = (item.thumbnail || rawUrl).replace(/^http:\/\//i, 'https://');
    if (!isSafePublicHttpsUrl(thumbUrl) || !isSafePublicHttpsUrl(rawUrl)) continue;

    const licenseLabel = formatOpenverseLicense(item.license, item.license_version);
    const creator = item.creator?.trim() || 'Creator';
    const sourceName = item.source ? `via ${item.source}` : '';

    results.push({
      id: item.id,
      provider: 'openverse',
      providerLabel: 'Openverse',
      title: item.title?.trim() || query,
      previewUrl: thumbUrl,
      importUrl: rawUrl,
      sourcePageUrl: item.foreign_landing_url || `https://openverse.org/image/${item.id}`,
      attribution: `${creator} ${sourceName}`.trim(),
      license: licenseLabel,
      width: Number(item.width) || 900,
      height: Number(item.height) || 700,
    });
  }

  return {
    items: results,
    hasMore: page < (data.page_count || page) && results.length > 0,
  };
}

function isCommercialSafeWikimediaLicense(rawLicense: string): string | null {
  const lower = rawLicense.toLowerCase();
  if (
    !lower ||
    lower.includes('non-commercial') ||
    lower.includes('by-nc') ||
    lower.includes('nd') ||
    lower.includes('fair use') ||
    lower.includes('copyrighted')
  ) {
    return null;
  }
  if (lower.includes('cc0') || lower.includes('public domain') || lower === 'pd') {
    return rawLicense;
  }
  if (lower.includes('cc-by') || lower.includes('cc by')) {
    return rawLicense;
  }
  return null;
}

async function searchWikimedia(
  query: string,
  page: number
): Promise<{ items: OnlineImageResult[]; hasMore: boolean }> {
  const offset = (page - 1) * 10;
  const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(
    `${query} filetype:bitmap`
  )}&gsrlimit=12&gsroffset=${offset}&prop=imageinfo&iiprop=url|mime|size|extmetadata&iiurlwidth=1000&format=json&origin=*`;

  const data = await fetchJsonWithTimeout<{
    error?: { code?: string; info?: string };
    continue?: { gsroffset?: number };
    query?: {
      pages?: Record<
        string,
        {
          pageid: number;
          title?: string;
          imageinfo?: Array<{
            url?: string;
            thumburl?: string;
            descriptionurl?: string;
            mime?: string;
            width?: number;
            height?: number;
            thumbwidth?: number;
            thumbheight?: number;
            extmetadata?: {
              LicenseShortName?: { value?: string };
              Artist?: { value?: string };
            };
          }>;
        }
      >;
    };
  }>(url);

  if (data.error) {
    return { items: [], hasMore: false };
  }

  const pages = Object.values(data.query?.pages || {});
  const results: OnlineImageResult[] = [];
  for (const p of pages) {
    const info = p.imageinfo?.[0];
    if (!info) continue;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(info.mime || '')) continue;

    const licenseRaw = info.extmetadata?.LicenseShortName?.value || '';
    const safeLicense = isCommercialSafeWikimediaLicense(licenseRaw);
    if (!safeLicense) continue;

    const importUrl = info.thumburl || info.url || '';
    const previewUrl = info.thumburl || info.url || '';
    if (!isAllowedImageUrl(importUrl, 'wikimedia')) continue;

    const rawArtist = (info.extmetadata?.Artist?.value || '').replace(/<[^>]+>/g, '').trim();
    const cleanTitle = (p.title || query).replace(/^File:/i, '').replace(/\.[^.]+$/, '');

    results.push({
      id: String(p.pageid),
      provider: 'wikimedia',
      providerLabel: 'Wikimedia Commons',
      title: cleanTitle,
      previewUrl,
      importUrl,
      sourcePageUrl: info.descriptionurl || 'https://commons.wikimedia.org',
      attribution: rawArtist ? rawArtist.slice(0, 80) : 'Wikimedia Commons contributor',
      license: safeLicense,
      width: Number(info.thumbwidth || info.width) || 900,
      height: Number(info.thumbheight || info.height) || 700,
      mimeType: info.mime,
    });
    if (results.length >= 10) break;
  }

  return {
    items: results,
    hasMore: Boolean(data.continue?.gsroffset),
  };
}

async function searchOpenFoodFacts(
  query: string,
  page: number
): Promise<{ items: OnlineImageResult[]; hasMore: boolean }> {
  // Trim helper suffix "grocery product" for food database matching
  const cleanFoodQuery = query.replace(/\s+grocery\s+product$/i, '').trim() || query;
  const url = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(
    cleanFoodQuery
  )}&search_simple=1&action=process&json=1&page=${page}&page_size=12&fields=code,product_name,brands,image_url,image_front_url,image_front_small_url`;

  const data = await fetchJsonWithTimeout<{
    page_count?: number;
    products?: Array<{
      code?: string;
      product_name?: string;
      brands?: string;
      image_url?: string;
      image_front_url?: string;
      image_front_small_url?: string;
    }>;
  }>(url);

  const results: OnlineImageResult[] = [];
  for (const prod of data.products || []) {
    const importUrl = (prod.image_front_url || prod.image_url || '').replace(/^http:\/\//i, 'https://');
    const previewUrl = (prod.image_front_small_url || importUrl).replace(/^http:\/\//i, 'https://');
    if (
      !isAllowedImageUrl(previewUrl, 'openfoodfacts') ||
      !isAllowedImageUrl(importUrl, 'openfoodfacts')
    ) {
      continue;
    }
    const label = [prod.brands?.split(',')[0]?.trim(), prod.product_name?.trim()]
      .filter(Boolean)
      .join(' – ');
    results.push({
      id: prod.code || importUrl,
      provider: 'openfoodfacts',
      providerLabel: 'Open Food Facts',
      title: label || cleanFoodQuery,
      previewUrl,
      importUrl,
      sourcePageUrl: prod.code
        ? `https://world.openfoodfacts.org/product/${encodeURIComponent(prod.code)}`
        : 'https://world.openfoodfacts.org',
      attribution: prod.brands
        ? `Open Food Facts · ${prod.brands.split(',')[0].trim()}`
        : 'Open Food Facts',
      license: 'Open Food Facts (ODbL / CC BY-SA)',
      width: 800,
      height: 800,
    });
    if (results.length >= 8) break;
  }

  return {
    items: results,
    hasMore: page < (data.page_count || page) && results.length > 0,
  };
}

export function getPublicProviders(): ProviderStatus[] {
  return [
    { id: 'openverse', label: 'Openverse', configured: true },
    { id: 'wikimedia', label: 'Wikimedia Commons', configured: true },
    { id: 'openfoodfacts', label: 'Open Food Facts', configured: true },
  ];
}

export async function handleImageSearchRequest(params: {
  query: string;
  provider?: string;
  page?: number;
  authHeader?: string;
  env: ServerEnv;
}): Promise<HandlerResponse> {
  const auth = await verifyAdminToken(params.authHeader, params.env);
  if (!auth.ok) {
    return { status: auth.status, body: { error: auth.error } };
  }

  const retryAfter = checkRateLimit(`${auth.userId}:search`, 30, 60_000);
  if (retryAfter !== null) {
    return {
      status: 429,
      headers: { 'Retry-After': String(retryAfter) },
      body: { error: 'Too many image search requests. Please wait a moment and try again.' },
    };
  }

  const query = (params.query || '').trim().replace(/\s+/g, ' ');
  if (query.length < 2 || query.length > 100) {
    return {
      status: 400,
      body: { error: 'Please enter a search term between 2 and 100 characters.' },
    };
  }

  const page = Number.isFinite(params.page) && (params.page || 0) >= 1 ? Math.floor(params.page!) : 1;
  const requestedProvider = (params.provider || 'all').toLowerCase() as SearchProviderFilter;
  const shouldRun = (id: ProviderId) => requestedProvider === 'all' || requestedProvider === id;

  const tasks: Array<Promise<{ items: OnlineImageResult[]; hasMore: boolean }>> = [];
  if (shouldRun('openverse')) tasks.push(searchOpenverse(query, page));
  if (shouldRun('wikimedia')) tasks.push(searchWikimedia(query, page));
  if (shouldRun('openfoodfacts')) tasks.push(searchOpenFoodFacts(query, page));

  if (tasks.length === 0) {
    return {
      status: 400,
      body: { error: 'Unsupported public image source selected.' },
    };
  }

  const settled = await Promise.allSettled(tasks);
  const buckets: OnlineImageResult[][] = [];
  const warnings: string[] = [];
  let hasMore = false;

  for (const outcome of settled) {
    if (outcome.status === 'fulfilled') {
      if (outcome.value.items.length > 0) buckets.push(outcome.value.items);
      if (outcome.value.hasMore) hasMore = true;
    } else {
      warnings.push(
        outcome.reason instanceof Error ? outcome.reason.message : 'One image source is temporarily busy'
      );
    }
  }

  // Interleave results across sources cleanly
  const results: OnlineImageResult[] = [];
  const seenUrls = new Set<string>();
  const maxLen = Math.max(0, ...buckets.map((b) => b.length));
  for (let i = 0; i < maxLen; i++) {
    for (const bucket of buckets) {
      const candidate = bucket[i];
      if (candidate && !seenUrls.has(candidate.importUrl)) {
        seenUrls.add(candidate.importUrl);
        results.push(candidate);
      }
    }
  }

  return {
    status: 200,
    body: {
      query,
      page,
      hasMore,
      results,
      providers: getPublicProviders(),
      warnings,
    },
  };
}

async function resolveAuthoritativeImportUrl(payload: ImportImagePayload): Promise<string> {
  if (payload.provider === 'openverse') {
    const cleanId = (payload.imageId || '').trim();
    if (!UUID_REGEX.test(cleanId)) {
      throw new Error('Invalid Openverse image identifier.');
    }
    const detail = await fetchJsonWithTimeout<{ url?: string; thumbnail?: string }>(
      `https://api.openverse.org/v1/images/${encodeURIComponent(cleanId)}/`
    );
    const verified = (detail.url || detail.thumbnail || '').replace(/^http:\/\//i, 'https://');
    if (!isSafePublicHttpsUrl(verified)) {
      throw new Error('Verified Openverse image URL is invalid or unsafe.');
    }
    return verified;
  }

  const rawUrl = (payload.imageUrl || '').trim();
  if (!isAllowedImageUrl(rawUrl, payload.provider)) {
    throw new Error('Selected image URL is not on an approved provider domain.');
  }
  return rawUrl;
}

async function downloadValidatedImageBytes(
  initialUrl: string,
  provider: ProviderId
): Promise<{ bytes: Uint8Array; mimeType: string; extension: string }> {
  let currentUrl = initialUrl;

  for (let hop = 0; hop <= 2; hop++) {
    const allowed =
      provider === 'openverse'
        ? isSafePublicHttpsUrl(currentUrl)
        : isAllowedImageUrl(currentUrl, provider);
    if (!allowed) {
      throw new Error('Blocked image URL: unsafe or unapproved image host.');
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), IMPORT_TIMEOUT_MS);

    try {
      const res = await fetch(currentUrl, {
        headers: { 'User-Agent': USER_AGENT, Accept: 'image/*' },
        redirect: 'manual',
        signal: controller.signal,
      });

      if (res.status >= 300 && res.status < 400) {
        const location = res.headers.get('location');
        if (!location) throw new Error('Invalid image redirect response.');
        currentUrl = new URL(location, currentUrl).toString();
        continue;
      }

      if (!res.ok) {
        throw new Error(`Image download failed (HTTP ${res.status}).`);
      }

      const contentLength = Number(res.headers.get('content-length') || '0');
      if (contentLength > MAX_IMAGE_BYTES) {
        throw new Error('Selected image exceeds the 5 MB storage limit.');
      }

      const reader = res.body?.getReader();
      if (!reader) {
        const buf = new Uint8Array(await res.arrayBuffer());
        if (buf.byteLength > MAX_IMAGE_BYTES) {
          throw new Error('Selected image exceeds the 5 MB storage limit.');
        }
        const detected = detectImageFromBytes(buf);
        if (!detected) {
          throw new Error('Downloaded file is not a valid JPG, PNG, WebP, or GIF image.');
        }
        return { bytes: buf, ...detected };
      }

      const chunks: Uint8Array[] = [];
      let total = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          total += value.byteLength;
          if (total > MAX_IMAGE_BYTES) {
            await reader.cancel().catch(() => {});
            throw new Error('Selected image exceeds the 5 MB storage limit.');
          }
          chunks.push(value);
        }
      }

      const merged = new Uint8Array(total);
      let offset = 0;
      for (const chunk of chunks) {
        merged.set(chunk, offset);
        offset += chunk.byteLength;
      }

      const detected = detectImageFromBytes(merged);
      if (!detected) {
        throw new Error('Downloaded file is not a valid JPG, PNG, WebP, or GIF image.');
      }
      return { bytes: merged, ...detected };
    } finally {
      clearTimeout(timer);
    }
  }

  throw new Error('Too many redirects while downloading image.');
}

export async function handleImageImportRequest(params: {
  payload: ImportImagePayload;
  authHeader?: string;
  env: ServerEnv;
}): Promise<HandlerResponse> {
  const auth = await verifyAdminToken(params.authHeader, params.env);
  if (!auth.ok) {
    return { status: auth.status, body: { error: auth.error } };
  }

  const retryAfter = checkRateLimit(`${auth.userId}:import`, 20, 60_000);
  if (retryAfter !== null) {
    return {
      status: 429,
      headers: { 'Retry-After': String(retryAfter) },
      body: { error: 'Too many image imports. Please wait a moment and try again.' },
    };
  }

  const provider = params.payload?.provider;
  if (provider !== 'openverse' && provider !== 'wikimedia' && provider !== 'openfoodfacts') {
    return { status: 400, body: { error: 'Unsupported public image source.' } };
  }

  try {
    const authoritativeUrl = await resolveAuthoritativeImportUrl(params.payload);
    const { bytes, mimeType, extension } = await downloadValidatedImageBytes(
      authoritativeUrl,
      provider
    );

    const rawFolder =
      (params.payload?.categorySlug || 'online-imports')
        .toLowerCase()
        .replace(/[^a-z0-9-_]/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '') || 'online-imports';

    const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension}`;
    const storagePath = `${rawFolder}/${uniqueName}`;
    const uploadEndpoint = `${auth.supabaseUrl}/storage/v1/object/product-images/${storagePath}`;

    const uploadRes = await fetch(uploadEndpoint, {
      method: 'POST',
      headers: {
        apikey: auth.supabaseAnonKey,
        Authorization: `Bearer ${auth.token}`,
        'Content-Type': mimeType,
        'Cache-Control': '3600',
        'x-upsert': 'false',
      },
      body: bytes as unknown as BodyInit,
    });

    if (!uploadRes.ok) {
      const errText = await uploadRes.text().catch(() => '');
      throw new Error(
        `Failed to store image in Supabase Storage (${uploadRes.status}): ${errText.slice(0, 180)}`
      );
    }

    const publicUrl = `${auth.supabaseUrl}/storage/v1/object/public/product-images/${storagePath}`;
    const importedAt = new Date().toISOString();

    fetch(`${auth.supabaseUrl}/rest/v1/admin_activity_logs`, {
      method: 'POST',
      headers: {
        apikey: auth.supabaseAnonKey,
        Authorization: `Bearer ${auth.token}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({
        admin_id: auth.userId,
        admin_email: auth.email,
        action: 'image_imported_online',
        entity_type: 'product_image',
        entity_id: String(params.payload.imageId || ''),
        details: {
          provider,
          storage_path: storagePath,
          source_url: params.payload.sourcePageUrl || authoritativeUrl,
        },
      }),
    }).catch(() => {});

    const result: ImportImageResult = {
      publicUrl,
      storagePath,
      sourceProvider: provider,
      sourceImageId: String(params.payload.imageId || ''),
      sourceUrl: params.payload.sourcePageUrl || authoritativeUrl,
      attribution: params.payload.attribution || '',
      importedAt,
      mimeType,
      sizeBytes: bytes.byteLength,
    };

    return { status: 200, body: { ...result } };
  } catch (err) {
    return {
      status: 400,
      body: {
        error: err instanceof Error ? err.message : 'Unable to import the selected image.',
      },
    };
  }
}
