-- =============================================================================
-- IndustryResource — Complete Photo Storage & Tables Setup (Idempotent)
-- =============================================================================
-- Paste and run once in Supabase SQL Editor:
-- https://supabase.com/dashboard/project/cmrhvsiqlzntxwftfryj/sql/new
--
-- Fixes "Bucket not found" (NoSuchBucket) for:
--   - material-photos  (used by /materials/new & /materials & /materials/$slug)
--   - machine-photos   (used by /machines/new & /machines & /machines/$slug)
--   - vendor-photos    (used by /register-vendor & /dashboard & /vendor/$slug)
--
-- Also ensures public.material_photos and public.machine_photos tables exist
-- with proper RLS and folder-ownership storage policies (no deprecated auth.role()).
-- =============================================================================

-- ─── 1. Create public storage buckets ────────────────────────────────────────

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('material-photos', 'material-photos', true, 10485760, ARRAY['image/jpeg','image/png','image/webp','image/gif']),
  ('machine-photos',  'machine-photos',  true, 10485760, ARRAY['image/jpeg','image/png','image/webp','image/gif']),
  ('vendor-photos',   'vendor-photos',   true,  5242880, ARRAY['image/jpeg','image/png','image/webp'])
ON CONFLICT (id) DO UPDATE SET
  public             = EXCLUDED.public,
  file_size_limit    = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- ─── 2. Storage RLS policies (folder-scoped to vendor owner) ─────────────────
-- All upload paths start with "{vendor_id}/..." so only the owning vendor
-- can insert, update, or delete files inside their own folder.

-- material-photos
DROP POLICY IF EXISTS "material-photos: public read" ON storage.objects;
DROP POLICY IF EXISTS "material-photos: authenticated upload" ON storage.objects;
DROP POLICY IF EXISTS "material-photos: authenticated update" ON storage.objects;
DROP POLICY IF EXISTS "material-photos: authenticated delete" ON storage.objects;
DROP POLICY IF EXISTS "material-photos: vendor upload" ON storage.objects;
DROP POLICY IF EXISTS "material-photos: vendor update" ON storage.objects;
DROP POLICY IF EXISTS "material-photos: vendor delete" ON storage.objects;

CREATE POLICY "material-photos: public read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'material-photos');

CREATE POLICY "material-photos: vendor upload"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'material-photos'
    AND (storage.foldername(name))[1] IN (
      SELECT id::text FROM public.vendors WHERE user_id = (select auth.uid())
    )
  );

CREATE POLICY "material-photos: vendor update"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'material-photos'
    AND (storage.foldername(name))[1] IN (
      SELECT id::text FROM public.vendors WHERE user_id = (select auth.uid())
    )
  )
  WITH CHECK (
    bucket_id = 'material-photos'
    AND (storage.foldername(name))[1] IN (
      SELECT id::text FROM public.vendors WHERE user_id = (select auth.uid())
    )
  );

CREATE POLICY "material-photos: vendor delete"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'material-photos'
    AND (storage.foldername(name))[1] IN (
      SELECT id::text FROM public.vendors WHERE user_id = (select auth.uid())
    )
  );

-- machine-photos
DROP POLICY IF EXISTS "machine-photos: public read" ON storage.objects;
DROP POLICY IF EXISTS "machine-photos: authenticated upload" ON storage.objects;
DROP POLICY IF EXISTS "machine-photos: authenticated update" ON storage.objects;
DROP POLICY IF EXISTS "machine-photos: authenticated delete" ON storage.objects;
DROP POLICY IF EXISTS "machine-photos: vendor upload" ON storage.objects;
DROP POLICY IF EXISTS "machine-photos: vendor update" ON storage.objects;
DROP POLICY IF EXISTS "machine-photos: vendor delete" ON storage.objects;

CREATE POLICY "machine-photos: public read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'machine-photos');

CREATE POLICY "machine-photos: vendor upload"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'machine-photos'
    AND (storage.foldername(name))[1] IN (
      SELECT id::text FROM public.vendors WHERE user_id = (select auth.uid())
    )
  );

CREATE POLICY "machine-photos: vendor update"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'machine-photos'
    AND (storage.foldername(name))[1] IN (
      SELECT id::text FROM public.vendors WHERE user_id = (select auth.uid())
    )
  )
  WITH CHECK (
    bucket_id = 'machine-photos'
    AND (storage.foldername(name))[1] IN (
      SELECT id::text FROM public.vendors WHERE user_id = (select auth.uid())
    )
  );

CREATE POLICY "machine-photos: vendor delete"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'machine-photos'
    AND (storage.foldername(name))[1] IN (
      SELECT id::text FROM public.vendors WHERE user_id = (select auth.uid())
    )
  );

-- vendor-photos
DROP POLICY IF EXISTS "vendor-photos: public read" ON storage.objects;
DROP POLICY IF EXISTS "vendor-photos: vendor upload" ON storage.objects;
DROP POLICY IF EXISTS "vendor-photos: vendor update" ON storage.objects;
DROP POLICY IF EXISTS "vendor-photos: vendor delete" ON storage.objects;

CREATE POLICY "vendor-photos: public read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'vendor-photos');

CREATE POLICY "vendor-photos: vendor upload"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'vendor-photos'
    AND (storage.foldername(name))[1] IN (
      SELECT id::text FROM public.vendors WHERE user_id = (select auth.uid())
    )
  );

CREATE POLICY "vendor-photos: vendor update"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'vendor-photos'
    AND (storage.foldername(name))[1] IN (
      SELECT id::text FROM public.vendors WHERE user_id = (select auth.uid())
    )
  )
  WITH CHECK (
    bucket_id = 'vendor-photos'
    AND (storage.foldername(name))[1] IN (
      SELECT id::text FROM public.vendors WHERE user_id = (select auth.uid())
    )
  );

CREATE POLICY "vendor-photos: vendor delete"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'vendor-photos'
    AND (storage.foldername(name))[1] IN (
      SELECT id::text FROM public.vendors WHERE user_id = (select auth.uid())
    )
  );

-- ─── 3. Ensure photo metadata tables & RLS exist (idempotent) ────────────────

CREATE TABLE IF NOT EXISTS public.material_photos (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  material_id UUID NOT NULL REFERENCES public.material_listings(id) ON DELETE CASCADE,
  photo_url   TEXT NOT NULL,
  is_primary  BOOLEAN DEFAULT FALSE,
  sort_order  INT DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT ON public.material_photos TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.material_photos TO authenticated;
GRANT ALL ON public.material_photos TO service_role;
ALTER TABLE public.material_photos ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view material photos" ON public.material_photos;
DROP POLICY IF EXISTS "Vendor manages own material photos" ON public.material_photos;

CREATE POLICY "Anyone can view material photos"
  ON public.material_photos FOR SELECT
  USING (true);

CREATE POLICY "Vendor manages own material photos"
  ON public.material_photos FOR ALL
  TO authenticated
  USING (
    (select auth.uid()) IN (
      SELECT v.user_id
      FROM public.vendors v
      JOIN public.material_listings m ON m.vendor_id = v.id
      WHERE m.id = material_id
    )
  )
  WITH CHECK (
    (select auth.uid()) IN (
      SELECT v.user_id
      FROM public.vendors v
      JOIN public.material_listings m ON m.vendor_id = v.id
      WHERE m.id = material_id
    )
  );

CREATE TABLE IF NOT EXISTS public.machine_photos (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  machine_id UUID NOT NULL REFERENCES public.machine_listings(id) ON DELETE CASCADE,
  photo_url  TEXT NOT NULL,
  is_primary BOOLEAN DEFAULT FALSE,
  sort_order INT DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT ON public.machine_photos TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.machine_photos TO authenticated;
GRANT ALL ON public.machine_photos TO service_role;
ALTER TABLE public.machine_photos ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view machine photos" ON public.machine_photos;
DROP POLICY IF EXISTS "Vendor manages own machine photos" ON public.machine_photos;

CREATE POLICY "Anyone can view machine photos"
  ON public.machine_photos FOR SELECT
  USING (true);

CREATE POLICY "Vendor manages own machine photos"
  ON public.machine_photos FOR ALL
  TO authenticated
  USING (
    (select auth.uid()) IN (
      SELECT v.user_id
      FROM public.vendors v
      JOIN public.machine_listings m ON m.vendor_id = v.id
      WHERE m.id = machine_id
    )
  )
  WITH CHECK (
    (select auth.uid()) IN (
      SELECT v.user_id
      FROM public.vendors v
      JOIN public.machine_listings m ON m.vendor_id = v.id
      WHERE m.id = machine_id
    )
  );

-- ─── 4. Verify buckets created ───────────────────────────────────────────────

SELECT id, name, public, file_size_limit, allowed_mime_types
FROM storage.buckets
WHERE id IN ('material-photos', 'machine-photos', 'vendor-photos')
ORDER BY id;
