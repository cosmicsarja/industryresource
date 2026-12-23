-- =============================================================================
-- IndustryResource — Phase 7 SQL Migration Proposal (FOR OWNER REVIEW ONLY)
-- =============================================================================
-- DO NOT RUN UNTIL REVIEWED & APPROVED.
-- Prerequisite: apply supabase/migrations/20260727180000_matching_reviews_specs.sql
-- first (creates requirement_matches, requirements.city, reviews.requirement_id,
-- reviews.material_order_id, and extended search_machines RPC).
--
-- Features covered:
--   1. Machine capability filtering on vendors (GIN index + search RPC)
--   2. Requirement auto-matching with transparent match_reasons[]
--   3. Deal-verified reviews (one per deal) + review reporting & moderation
-- =============================================================================

-- ─── 1. Machine Capability Filtering on Vendors ──────────────────────────────

CREATE INDEX IF NOT EXISTS idx_vendors_machine_list_gin
  ON public.vendors
  USING gin (machine_list jsonb_path_ops);

CREATE OR REPLACE FUNCTION public.search_vendors_by_capability(
  capability_query TEXT DEFAULT NULL,
  filter_category  UUID DEFAULT NULL,
  filter_zone      TEXT DEFAULT NULL,
  min_machine_qty  INT  DEFAULT NULL
)
RETURNS SETOF public.vendors
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT v.*
  FROM public.vendors v
  WHERE v.is_active = true
    AND (filter_category IS NULL OR v.category_id = filter_category)
    AND (filter_zone IS NULL OR v.zone::TEXT = filter_zone)
    AND (
      capability_query IS NULL
      OR trim(capability_query) = ''
      OR EXISTS (
        SELECT 1
        FROM jsonb_array_elements(COALESCE(v.machine_list, '[]'::jsonb)) AS m
        WHERE COALESCE(m->>'name', '') ILIKE ('%' || capability_query || '%')
          AND (
            min_machine_qty IS NULL
            OR (
              COALESCE(m->>'count', '') ~ '^[0-9]+$'
              AND (m->>'count')::INT >= min_machine_qty
            )
          )
      )
    )
  ORDER BY v.is_featured DESC, v.is_verified DESC, v.rating_avg DESC, v.business_name ASC;
END;
$$;

GRANT EXECUTE ON FUNCTION public.search_vendors_by_capability(TEXT, UUID, TEXT, INT)
  TO anon, authenticated;

-- ─── 2. Requirement Auto-Matching with Transparent Reasons ───────────────────

ALTER TABLE public.requirement_matches
  ADD COLUMN IF NOT EXISTS match_reasons TEXT[] NOT NULL DEFAULT '{}';

CREATE OR REPLACE FUNCTION public.match_vendors_on_requirement()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Always scope trigger to authenticated owner matching
  IF NEW.category_id IS NULL THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.requirement_matches (requirement_id, vendor_id, match_score, match_reasons)
  SELECT
    NEW.id,
    v.id,
    (
      3 -- category match
      + CASE WHEN v.zone::TEXT = NEW.zone_preference AND NEW.zone_preference IS NOT NULL THEN 2 ELSE 0 END
      + CASE WHEN v.is_verified THEN 1 ELSE 0 END
      + CASE
          WHEN EXISTS (
            SELECT 1
            FROM jsonb_array_elements(COALESCE(v.machine_list, '[]'::jsonb)) AS m
            WHERE length(COALESCE(m->>'name', '')) >= 3
              AND (NEW.title || ' ' || COALESCE(NEW.description, '')) ILIKE ('%' || (m->>'name') || '%')
          ) THEN 2
          ELSE 0
        END
      + LEAST(ROUND(v.rating_avg)::INT, 5)
    ) AS match_score,
    array_remove(ARRAY[
      'Matches category',
      CASE WHEN v.zone::TEXT = NEW.zone_preference AND NEW.zone_preference IS NOT NULL
           THEN 'Same zone: ' || v.zone::TEXT ELSE NULL END,
      CASE WHEN EXISTS (
            SELECT 1
            FROM jsonb_array_elements(COALESCE(v.machine_list, '[]'::jsonb)) AS m
            WHERE length(COALESCE(m->>'name', '')) >= 3
              AND (NEW.title || ' ' || COALESCE(NEW.description, '')) ILIKE ('%' || (m->>'name') || '%')
          ) THEN 'Listed machine matches requirement' ELSE NULL END,
      CASE WHEN v.is_verified THEN 'Verified workshop' ELSE NULL END
    ], NULL) AS match_reasons
  FROM public.vendors v
  WHERE v.category_id = NEW.category_id
    AND v.is_active = true
    AND v.user_id <> NEW.customer_id
  ORDER BY match_score DESC, v.rating_avg DESC, v.is_featured DESC
  LIMIT 10
  ON CONFLICT (requirement_id, vendor_id) DO UPDATE
    SET match_score = EXCLUDED.match_score,
        match_reasons = EXCLUDED.match_reasons;

  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.match_vendors_on_requirement() FROM PUBLIC, anon, authenticated;

-- ─── 3. Deal-Verified Reviews + Reporting & Moderation ───────────────────────

-- Link reviews to direct enquiries as a third verified deal path
ALTER TABLE public.reviews
  ADD COLUMN IF NOT EXISTS enquiry_id UUID REFERENCES public.enquiries(id) ON DELETE SET NULL;

-- Moderation status on reviews
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'review_moderation_t') THEN
    CREATE TYPE public.review_moderation_t AS ENUM ('published', 'flagged', 'hidden');
  END IF;
END $$;

ALTER TABLE public.reviews
  ADD COLUMN IF NOT EXISTS moderation_status public.review_moderation_t NOT NULL DEFAULT 'published';

-- One review per real deal (requirement, material_order, or enquiry)
DROP INDEX IF EXISTS reviews_unique_per_transaction;
CREATE UNIQUE INDEX IF NOT EXISTS reviews_unique_per_deal
  ON public.reviews (
    vendor_id,
    customer_id,
    COALESCE(requirement_id::TEXT, material_order_id::TEXT, enquiry_id::TEXT, 'none')
  );

-- Server-side trigger: NEVER trust client-supplied is_verified = true!
CREATE OR REPLACE FUNCTION public.verify_review_deal()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_valid_deal BOOLEAN := false;
BEGIN
  IF NEW.material_order_id IS NOT NULL THEN
    SELECT EXISTS (
      SELECT 1 FROM public.material_orders o
      WHERE o.id = NEW.material_order_id
        AND o.vendor_id = NEW.vendor_id
        AND o.buyer_id = NEW.customer_id
    ) INTO v_valid_deal;
  ELSIF NEW.requirement_id IS NOT NULL THEN
    SELECT EXISTS (
      SELECT 1 FROM public.requirements r
      WHERE r.id = NEW.requirement_id
        AND r.customer_id = NEW.customer_id
    ) INTO v_valid_deal;
  ELSIF NEW.enquiry_id IS NOT NULL THEN
    SELECT EXISTS (
      SELECT 1 FROM public.enquiries e
      WHERE e.id = NEW.enquiry_id
        AND e.vendor_id = NEW.vendor_id
        AND e.customer_id = NEW.customer_id
    ) INTO v_valid_deal;
  END IF;

  IF NOT v_valid_deal THEN
    RAISE EXCEPTION 'A review must be linked to a real enquiry, requirement, or order with this vendor.';
  END IF;

  NEW.is_verified := true;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.verify_review_deal() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_verify_review_deal ON public.reviews;
CREATE TRIGGER trg_verify_review_deal
  BEFORE INSERT ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.verify_review_deal();

-- Hide moderated reviews from public SELECT while keeping them visible to author & admin
DROP POLICY IF EXISTS "Reviews public read" ON public.reviews;
CREATE POLICY "Reviews public read"
  ON public.reviews FOR SELECT
  USING (
    moderation_status = 'published'
    OR (select auth.uid()) = customer_id
    OR public.has_role((select auth.uid()), 'admin')
  );

-- Review reports table for community flagging & admin moderation
CREATE TABLE IF NOT EXISTS public.review_reports (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  review_id   UUID NOT NULL REFERENCES public.reviews(id) ON DELETE CASCADE,
  reporter_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reason      TEXT NOT NULL CHECK (reason IN ('spam', 'fake_deal', 'abusive', 'wrong_vendor', 'other')),
  details     TEXT,
  status      TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'reviewed', 'dismissed')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (review_id, reporter_id)
);

GRANT SELECT, INSERT ON public.review_reports TO authenticated;
GRANT UPDATE, DELETE ON public.review_reports TO authenticated;
GRANT ALL ON public.review_reports TO service_role;

ALTER TABLE public.review_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can report a review"
  ON public.review_reports FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = reporter_id);

CREATE POLICY "Reporter or admin reads review reports"
  ON public.review_reports FOR SELECT
  TO authenticated
  USING (
    (select auth.uid()) = reporter_id
    OR public.has_role((select auth.uid()), 'admin')
  );

CREATE POLICY "Admin moderates review reports"
  ON public.review_reports FOR UPDATE
  TO authenticated
  USING (public.has_role((select auth.uid()), 'admin'))
  WITH CHECK (public.has_role((select auth.uid()), 'admin'));
