-- ============================================================================
-- Migration 002: Online Image Search & Attribution Metadata on product_images
-- Adds optional provenance fields while preserving existing columns cleanly.
-- ============================================================================

ALTER TABLE public.product_images
  ADD COLUMN IF NOT EXISTS source_provider TEXT NOT NULL DEFAULT 'upload',
  ADD COLUMN IF NOT EXISTS source_image_id TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS source_url TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS attribution TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS imported_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_product_images_source
  ON public.product_images(source_provider, source_image_id);
