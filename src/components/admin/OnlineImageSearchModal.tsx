import React, { useEffect, useState } from 'react';
import {
  Check,
  Download,
  ExternalLink,
  Globe,
  ImageOff,
  Loader2,
  Maximize2,
  Search,
  Star,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  onlineImageService,
  type ImportedOnlineImageResult,
  type OnlineImageCandidate,
  type OnlineProviderStatus,
  type OnlineSearchProviderFilter,
} from '../../services/onlineImageService';

const QUICK_SEARCH_EXAMPLES = [
  'Ponni Rice',
  'Sunflower Oil',
  'Fresh Tomatoes',
  'Red Onion',
  'Eggs',
  'Turmeric Powder',
  'Milk Bottle',
];

const PUBLIC_SOURCES: OnlineProviderStatus[] = [
  { id: 'openverse', label: 'Openverse', configured: true },
  { id: 'wikimedia', label: 'Wikimedia Commons', configured: true },
  { id: 'openfoodfacts', label: 'Open Food Facts', configured: true },
];

function buildInitialQuery(productName: string): string {
  const trimmed = productName.trim();
  if (!trimmed) return '';
  if (/\b(grocery|product)\b/i.test(trimmed)) return trimmed;
  return `${trimmed} grocery product`;
}

interface OnlineImageSearchModalProps {
  open: boolean;
  onClose: () => void;
  initialQuery?: string;
  categorySlug?: string;
  onImported: (result: ImportedOnlineImageResult & { setAsPrimary: boolean }) => Promise<void> | void;
}

export const OnlineImageSearchModal: React.FC<OnlineImageSearchModalProps> = ({
  open,
  onClose,
  initialQuery = '',
  categorySlug = 'general',
  onImported,
}) => {
  const [query, setQuery] = useState('');
  const [provider, setProvider] = useState<OnlineSearchProviderFilter>('all');
  const [results, setResults] = useState<OnlineImageCandidate[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [searching, setSearching] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [selected, setSelected] = useState<OnlineImageCandidate | null>(null);
  const [previewItem, setPreviewItem] = useState<OnlineImageCandidate | null>(null);
  const [setAsPrimary, setSetAsPrimary] = useState(false);
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setSearchError(null);
    const nextInit = buildInitialQuery(initialQuery);
    if (nextInit) {
      setQuery(nextInit);
      void runSearch(nextInit, provider, 1, false);
    } else {
      setQuery('');
    }
    // Only auto-populate when modal opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  const runSearch = async (
    nextQuery: string,
    nextProvider: OnlineSearchProviderFilter = provider,
    nextPage = 1,
    append = false
  ) => {
    const clean = nextQuery.trim();
    if (clean.length < 2) {
      setSearchError('Enter at least 2 characters to search product images.');
      return;
    }

    if (append) setLoadingMore(true);
    else {
      setSearching(true);
      setHasSearched(true);
      setSelected(null);
    }
    setSearchError(null);

    try {
      const res = await onlineImageService.search(clean, nextProvider, nextPage);
      setPage(res.page);
      setHasMore(res.hasMore);
      setResults((prev) => {
        if (!append) return res.results;
        const existingKeys = new Set(prev.map((item) => `${item.provider}:${item.id}`));
        const additions = res.results.filter(
          (item) => !existingKeys.has(`${item.provider}:${item.id}`)
        );
        return [...prev, ...additions];
      });
    } catch (err) {
      if (!append) setResults([]);
      setSearchError(
        err instanceof Error ? err.message : 'Unable to search online images right now.'
      );
    } finally {
      setSearching(false);
      setLoadingMore(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runSearch(query, provider, 1, false);
  };

  const handleProviderChange = (next: OnlineSearchProviderFilter) => {
    setProvider(next);
    if (query.trim().length >= 2) {
      void runSearch(query, next, 1, false);
    }
  };

  const handleSelectAndPreview = (item: OnlineImageCandidate) => {
    setSelected(item);
    setPreviewItem(item);
  };

  const handleImport = async (candidate: OnlineImageCandidate) => {
    setImporting(true);
    try {
      const imported = await onlineImageService.importImage({
        candidate,
        categorySlug,
      });
      await onImported({ ...imported, setAsPrimary });
      toast.success('Image imported to NAINA STORE storage');
      setPreviewItem(null);
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to import selected image');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="online-image-search-title"
    >
      <div className="flex flex-col w-full max-w-4xl max-h-[94dvh] sm:max-h-[90dvh] rounded-t-3xl sm:rounded-3xl bg-[#FBF9F5] border border-[#234B36]/15 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 bg-[#234B36] px-4 sm:px-6 py-4 text-white shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 shrink-0">
              <Globe className="h-5 w-5 text-[#F1E8D5]" />
            </div>
            <div className="min-w-0">
              <h3
                id="online-image-search-title"
                className="font-display text-base sm:text-lg font-bold truncate"
              >
                Search Online
              </h3>
              <p className="text-[11px] sm:text-xs text-[#F1E8D5]/80 truncate">
                Free public image search (Openverse, Wikimedia Commons & Open Food Facts) — no API keys needed
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close online image search"
            className="rounded-xl p-2 text-white/80 hover:bg-white/10 hover:text-white shrink-0"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Search & Filter Controls */}
        <div className="border-b border-[#234B36]/10 bg-white px-4 sm:px-6 py-3.5 space-y-3 shrink-0">
          <form onSubmit={handleSubmit} className="flex gap-2">
            <div className="relative flex-1 min-w-0">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A47752]" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search grocery product images (e.g. Ponni Rice grocery product)..."
                className="w-full rounded-xl border border-[#234B36]/20 bg-white pl-9 pr-3 py-2.5 text-sm text-[#26352B] focus:border-[#234B36] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={searching}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#234B36] px-4 sm:px-5 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#1a3828] disabled:opacity-60 shrink-0"
            >
              {searching ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Search className="h-4 w-4" />
              )}
              <span>{searching ? 'Searching...' : 'Search'}</span>
            </button>
          </form>

          {/* Source Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleProviderChange('all')}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                provider === 'all'
                  ? 'bg-[#234B36] text-white'
                  : 'bg-[#F1E8D5]/70 text-[#26352B] hover:bg-[#F1E8D5]'
              }`}
            >
              All Public Sources
            </button>
            {PUBLIC_SOURCES.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => handleProviderChange(p.id)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  provider === p.id
                    ? 'bg-[#234B36] text-white'
                    : 'bg-[#F1E8D5]/70 text-[#26352B] hover:bg-[#F1E8D5]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Quick Search Suggestions */}
          {!hasSearched && (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <span className="text-[11px] font-medium text-[#26352B]/60 mr-1">Try:</span>
              {QUICK_SEARCH_EXAMPLES.map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => {
                    setQuery(sample);
                    void runSearch(sample, provider, 1, false);
                  }}
                  className="rounded-lg border border-[#A47752]/25 bg-[#F1E8D5]/40 px-2.5 py-1 text-[11px] font-medium text-[#234B36] hover:bg-[#F1E8D5]"
                >
                  {sample}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Results Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-4">
          {searchError && (
            <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs sm:text-sm text-red-700">
              {searchError}
            </div>
          )}

          {searching ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl bg-white border border-[#234B36]/10 p-2.5 space-y-2 animate-pulse"
                >
                  <div className="aspect-square rounded-xl bg-[#F1E8D5]/70" />
                  <div className="h-3 w-3/4 rounded bg-gray-200" />
                  <div className="h-8 w-full rounded-xl bg-gray-100" />
                </div>
              ))}
            </div>
          ) : !hasSearched ? (
            <div className="rounded-2xl border border-dashed border-[#A47752]/40 bg-white p-8 sm:p-10 text-center space-y-2">
              <Globe className="h-9 w-9 mx-auto text-[#A47752]" />
              <p className="font-display text-sm sm:text-base font-semibold text-[#234B36]">
                Search Public Grocery & Product Photos
              </p>
              <p className="text-xs text-[#26352B]/65 max-w-md mx-auto">
                Preview larger image, licensing, and source attribution, then import straight into
                NAINA STORE&apos;s Supabase Storage.
              </p>
            </div>
          ) : results.length === 0 ? (
            <div className="rounded-2xl border border-[#234B36]/10 bg-white p-8 text-center space-y-2">
              <ImageOff className="h-9 w-9 mx-auto text-[#A47752]/60" />
              <p className="font-display text-sm font-semibold text-[#234B36]">
                No images found for &ldquo;{query}&rdquo;
              </p>
              <p className="text-xs text-[#26352B]/65">
                Public image sources work best with general terms (try removing brand/weight or
                searching &ldquo;Basmati Rice&rdquo;, &ldquo;Tomatoes&rdquo;, or &ldquo;Cooking
                Oil&rdquo;).
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
                {results.map((item) => {
                  const isSelected =
                    selected?.id === item.id && selected?.provider === item.provider;
                  return (
                    <div
                      key={`${item.provider}-${item.id}`}
                      className={`min-w-0 flex flex-col rounded-2xl border bg-white p-2.5 shadow-xs transition ${
                        isSelected
                          ? 'border-[#234B36] ring-2 ring-[#234B36]/25'
                          : 'border-[#234B36]/12 hover:border-[#234B36]/30'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectAndPreview(item)}
                        className="relative aspect-square w-full rounded-xl bg-[#F1E8D5]/40 overflow-hidden mb-2 text-left group"
                      >
                        <img
                          src={item.previewUrl}
                          alt={item.title}
                          loading="lazy"
                          className="h-full w-full object-contain p-1 group-hover:scale-105 transition-transform"
                        />
                        <span
                          aria-hidden="true"
                          className="absolute top-1.5 right-1.5 rounded-lg bg-black/55 p-1.5 text-white"
                        >
                          <Maximize2 className="h-3.5 w-3.5" />
                        </span>
                        <span className="absolute bottom-1.5 left-1.5 rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-semibold text-[#234B36] shadow-xs max-w-[85%] truncate">
                          {item.providerLabel}
                        </span>
                      </button>

                      <p className="text-xs font-medium text-[#26352B] line-clamp-2 break-words mb-1">
                        {item.title}
                      </p>
                      <p className="text-[10px] text-[#26352B]/60 truncate mb-2 flex-1">
                        {item.license}
                      </p>

                      <div className="flex items-center gap-1.5 min-w-0">
                        <button
                          type="button"
                          onClick={() => handleSelectAndPreview(item)}
                          className={`flex-1 min-w-0 min-h-[36px] inline-flex items-center justify-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition ${
                            isSelected
                              ? 'bg-[#234B36] text-white'
                              : 'border border-[#234B36]/25 bg-white text-[#234B36] hover:bg-[#DCE8D9]/50'
                          }`}
                        >
                          {isSelected && <Check className="h-3.5 w-3.5 shrink-0" />}
                          <span className="truncate">
                            {isSelected ? 'Selected' : 'Select Image'}
                          </span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {hasMore && (
                <div className="pt-2 text-center">
                  <button
                    type="button"
                    disabled={loadingMore}
                    onClick={() => void runSearch(query, provider, page + 1, true)}
                    className="inline-flex items-center gap-2 rounded-xl border border-[#234B36]/25 bg-white px-5 py-2.5 text-xs sm:text-sm font-semibold text-[#234B36] hover:bg-[#F1E8D5] disabled:opacity-60"
                  >
                    {loadingMore && <Loader2 className="h-4 w-4 animate-spin" />}
                    <span>{loadingMore ? 'Loading more...' : 'Load More Results'}</span>
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {/* Bottom Selection & Import Bar */}
        {selected && (
          <div className="border-t border-[#234B36]/15 bg-white px-4 sm:px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0 pb-safe">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={selected.previewUrl}
                alt={selected.title}
                className="h-12 w-12 rounded-xl object-contain bg-[#F1E8D5]/50 border border-[#234B36]/10 shrink-0"
              />
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-semibold text-[#234B36] truncate">
                  {selected.title}
                </p>
                <p className="text-[11px] text-[#26352B]/65 truncate">
                  {selected.providerLabel} · {selected.attribution} · {selected.license}
                </p>
                <label className="mt-1 inline-flex items-center gap-1.5 text-xs text-[#26352B] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={setAsPrimary}
                    onChange={(e) => setSetAsPrimary(e.target.checked)}
                    className="h-3.5 w-3.5 accent-[#234B36]"
                  />
                  <Star className="h-3 w-3 text-[#A47752]" />
                  <span>Set as primary product image</span>
                </label>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setPreviewItem(selected)}
                className="rounded-xl border border-[#234B36]/20 px-3 py-2.5 text-xs font-semibold text-[#234B36] hover:bg-[#F1E8D5]"
              >
                Preview Large
              </button>
              <button
                type="button"
                disabled={importing}
                onClick={() => void handleImport(selected)}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#234B36] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#1a3828] disabled:opacity-60"
              >
                {importing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Download className="h-4 w-4" />
                )}
                <span>{importing ? 'Importing...' : 'Import Image'}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Larger Image Preview & Licensing Confirmation Lightbox */}
      {previewItem && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-4"
          onClick={() => setPreviewItem(null)}
        >
          <div
            className="w-full max-w-xl rounded-3xl bg-white p-4 sm:p-6 shadow-2xl space-y-4 max-h-[90dvh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <span className="inline-block rounded-full bg-[#DCE8D9] px-2.5 py-0.5 text-[11px] font-semibold text-[#234B36] mb-1">
                  Source: {previewItem.providerLabel}
                </span>
                <h4 className="font-display text-base font-bold text-[#234B36] break-words">
                  {previewItem.title}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="rounded-xl p-1.5 hover:bg-gray-100 shrink-0"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="rounded-2xl bg-[#F1E8D5]/40 border border-[#234B36]/10 p-2 flex items-center justify-center max-h-[46dvh] overflow-hidden">
              <img
                src={previewItem.importUrl}
                alt={previewItem.title}
                className="max-h-[42dvh] w-auto max-w-full object-contain rounded-xl"
              />
            </div>

            <div className="rounded-2xl bg-[#FBF9F5] border border-[#234B36]/10 p-3 text-xs text-[#26352B]/80 space-y-1">
              <p>
                <strong className="text-[#234B36]">Attribution:</strong> {previewItem.attribution}
              </p>
              <p>
                <strong className="text-[#234B36]">License:</strong> {previewItem.license}
              </p>
              <a
                href={previewItem.sourcePageUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-[#234B36] hover:underline pt-0.5"
              >
                View Original Source
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>

            <label className="flex items-center gap-2 text-xs font-medium text-[#26352B] cursor-pointer">
              <input
                type="checkbox"
                checked={setAsPrimary}
                onChange={(e) => setSetAsPrimary(e.target.checked)}
                className="h-4 w-4 accent-[#234B36]"
              />
              <span>Set imported image as the product&apos;s primary image</span>
            </label>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setSelected(previewItem);
                  setPreviewItem(null);
                }}
                className="rounded-xl border border-[#234B36]/20 px-4 py-2.5 text-xs font-semibold text-[#234B36]"
              >
                Keep Selected
              </button>
              <button
                type="button"
                disabled={importing}
                onClick={() => void handleImport(previewItem)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#234B36] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1a3828] disabled:opacity-60"
              >
                {importing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Download className="h-4 w-4" />
                )}
                <span>{importing ? 'Importing to Storage...' : 'Confirm & Import Image'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
