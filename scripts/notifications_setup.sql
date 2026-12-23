-- =============================================================================
-- IndustryResource — Automatic Notifications (In-App + WhatsApp/SMS Queue)
-- =============================================================================
-- Paste and run once in Supabase SQL Editor:
-- https://supabase.com/dashboard/project/cmrhvsiqlzntxwftfryj/sql/new
--
-- Features:
--   1. Notification preferences on public.profiles (linked mobile number)
--   2. public.notifications table with strict RLS (read & mark-read own only)
--   3. Automatic Postgres triggers for:
--        - Matched requirement lead -> vendor
--        - New quote received       -> buyer
--        - Quote accepted           -> vendor
--        - New workshop enquiry     -> vendor
--        - New machine enquiry      -> vendor
--        - New material enquiry     -> vendor
--        - New/updated order status -> vendor / buyer
--   4. Ready for outbound WhatsApp Business Cloud API via Edge Function
--      `supabase/functions/send-notification`
-- =============================================================================

-- ─── 1. User notification preferences on public.profiles ─────────────────────

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS notify_in_app   BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS notify_whatsapp BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS notify_sms      BOOLEAN NOT NULL DEFAULT false;

-- ─── 2. Notifications table ──────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.notifications (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  recipient_phone     TEXT,
  event_type          TEXT NOT NULL,
  title               TEXT NOT NULL,
  body                TEXT NOT NULL,
  link_url            TEXT,
  channel             TEXT NOT NULL DEFAULT 'in_app'
                      CHECK (channel IN ('in_app', 'whatsapp', 'sms')),
  delivery_status     TEXT NOT NULL DEFAULT 'skipped'
                      CHECK (delivery_status IN ('pending', 'sent', 'failed', 'skipped')),
  is_read             BOOLEAN NOT NULL DEFAULT false,
  provider_message_id TEXT,
  provider_error      TEXT,
  sent_at             TIMESTAMPTZ,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_unread
  ON public.notifications (user_id, is_read, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_notifications_pending_dispatch
  ON public.notifications (delivery_status, created_at)
  WHERE delivery_status = 'pending';

-- Explicit grants: authenticated users can ONLY read their rows & update is_read
GRANT SELECT ON public.notifications TO authenticated;
GRANT UPDATE (is_read) ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read own notifications" ON public.notifications;
DROP POLICY IF EXISTS "Users mark own notifications read" ON public.notifications;

CREATE POLICY "Users read own notifications"
  ON public.notifications FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "Users mark own notifications read"
  ON public.notifications FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

-- ─── 3. Helper: normalize phone & enqueue notification ───────────────────────

CREATE OR REPLACE FUNCTION public.enqueue_notification(
  p_user_id    UUID,
  p_phone      TEXT,
  p_event_type TEXT,
  p_title      TEXT,
  p_body       TEXT,
  p_link_url   TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_digits       TEXT;
  v_normalized   TEXT;
  v_in_app       BOOLEAN := true;
  v_whatsapp     BOOLEAN := true;
  v_sms          BOOLEAN := false;
  v_profile_wa   TEXT;
  v_profile_ph   TEXT;
  v_channel      TEXT := 'in_app';
  v_status       TEXT := 'skipped';
BEGIN
  IF p_user_id IS NULL THEN
    RETURN;
  END IF;

  SELECT
    COALESCE(notify_in_app, true),
    COALESCE(notify_whatsapp, true),
    COALESCE(notify_sms, false),
    whatsapp_number,
    phone
  INTO v_in_app, v_whatsapp, v_sms, v_profile_wa, v_profile_ph
  FROM public.profiles
  WHERE id = p_user_id;

  IF NOT v_in_app AND NOT v_whatsapp AND NOT v_sms THEN
    RETURN;
  END IF;

  -- Prefer explicit phone passed by trigger, else profile whatsapp_number, else profile phone
  v_digits := regexp_replace(COALESCE(NULLIF(trim(p_phone), ''), NULLIF(trim(v_profile_wa), ''), NULLIF(trim(v_profile_ph), ''), ''), '\D', '', 'g');
  IF length(v_digits) = 10 THEN
    v_normalized := '+91' || v_digits;
  ELSIF length(v_digits) > 10 THEN
    v_normalized := '+' || v_digits;
  ELSE
    v_normalized := NULL;
  END IF;

  IF v_normalized IS NOT NULL AND v_whatsapp THEN
    v_channel := 'whatsapp';
    v_status  := 'pending';
  ELSIF v_normalized IS NOT NULL AND v_sms THEN
    v_channel := 'sms';
    v_status  := 'pending';
  ELSE
    v_channel := 'in_app';
    v_status  := 'skipped';
  END IF;

  INSERT INTO public.notifications (
    user_id, recipient_phone, event_type, title, body, link_url, channel, delivery_status
  )
  VALUES (
    p_user_id, v_normalized, p_event_type, p_title, p_body, p_link_url, v_channel, v_status
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.enqueue_notification(UUID, TEXT, TEXT, TEXT, TEXT, TEXT)
  FROM PUBLIC, anon, authenticated;

-- ─── 4. Automatic triggers on marketplace events ─────────────────────────────

-- A) Matched requirement lead -> notify vendor
CREATE OR REPLACE FUNCTION public.trg_fn_notify_requirement_match()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_vendor_user UUID;
  v_vendor_phone TEXT;
  v_req_title TEXT;
BEGIN
  SELECT user_id, COALESCE(NULLIF(whatsapp, ''), phone)
    INTO v_vendor_user, v_vendor_phone
  FROM public.vendors
  WHERE id = NEW.vendor_id;

  SELECT title INTO v_req_title
  FROM public.requirements
  WHERE id = NEW.requirement_id;

  PERFORM public.enqueue_notification(
    v_vendor_user,
    v_vendor_phone,
    'requirement_matched',
    'New matched lead',
    'Requirement "' || COALESCE(v_req_title, 'New job request') || '" matches your workshop capabilities.',
    '/dashboard?tab=matched-reqs'
  );
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.trg_fn_notify_requirement_match() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_notify_requirement_match ON public.requirement_matches;
CREATE TRIGGER trg_notify_requirement_match
  AFTER INSERT ON public.requirement_matches
  FOR EACH ROW EXECUTE FUNCTION public.trg_fn_notify_requirement_match();

-- B) New quote submitted -> notify buyer; Quote accepted -> notify vendor
CREATE OR REPLACE FUNCTION public.trg_fn_notify_quote()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_customer_id UUID;
  v_req_title TEXT;
  v_vendor_user UUID;
  v_vendor_name TEXT;
  v_vendor_phone TEXT;
BEGIN
  SELECT customer_id, title INTO v_customer_id, v_req_title
  FROM public.requirements
  WHERE id = NEW.requirement_id;

  SELECT user_id, business_name, COALESCE(NULLIF(whatsapp, ''), phone)
    INTO v_vendor_user, v_vendor_name, v_vendor_phone
  FROM public.vendors
  WHERE id = NEW.vendor_id;

  IF TG_OP = 'INSERT' THEN
    PERFORM public.enqueue_notification(
      v_customer_id,
      NULL,
      'quote_received',
      'New quote received',
      COALESCE(v_vendor_name, 'A workshop') || ' quoted on "' || COALESCE(v_req_title, 'your requirement') || '"'
        || CASE WHEN NEW.price_estimate IS NOT NULL THEN ' (' || NEW.price_estimate || ')' ELSE '' END || '.',
      '/customer-dashboard?tab=requirements'
    );
  ELSIF TG_OP = 'UPDATE' AND NEW.is_accepted = true AND COALESCE(OLD.is_accepted, false) = false THEN
    PERFORM public.enqueue_notification(
      v_vendor_user,
      v_vendor_phone,
      'quote_accepted',
      'Your quote was accepted',
      'Buyer accepted your quote for "' || COALESCE(v_req_title, 'a requirement') || '".',
      '/dashboard?tab=matched-reqs'
    );
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.trg_fn_notify_quote() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_notify_quote ON public.quotes;
CREATE TRIGGER trg_notify_quote
  AFTER INSERT OR UPDATE OF is_accepted ON public.quotes
  FOR EACH ROW EXECUTE FUNCTION public.trg_fn_notify_quote();

-- C) Workshop direct enquiry -> notify vendor
CREATE OR REPLACE FUNCTION public.trg_fn_notify_vendor_enquiry()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_vendor_user UUID;
  v_vendor_phone TEXT;
BEGIN
  SELECT user_id, COALESCE(NULLIF(whatsapp, ''), phone)
    INTO v_vendor_user, v_vendor_phone
  FROM public.vendors
  WHERE id = NEW.vendor_id;

  PERFORM public.enqueue_notification(
    v_vendor_user,
    v_vendor_phone,
    'vendor_enquiry',
    'New workshop enquiry',
    COALESCE(NEW.name, 'A buyer') || ' sent an enquiry'
      || CASE WHEN NEW.phone IS NOT NULL THEN ' (' || NEW.phone || ')' ELSE '' END || '.',
    '/dashboard?tab=enquiries'
  );
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.trg_fn_notify_vendor_enquiry() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_notify_vendor_enquiry ON public.enquiries;
CREATE TRIGGER trg_notify_vendor_enquiry
  AFTER INSERT ON public.enquiries
  FOR EACH ROW EXECUTE FUNCTION public.trg_fn_notify_vendor_enquiry();

-- D) Machine enquiry -> notify vendor
CREATE OR REPLACE FUNCTION public.trg_fn_notify_machine_enquiry()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_vendor_user UUID;
  v_vendor_phone TEXT;
  v_title TEXT;
BEGIN
  SELECT v.user_id, COALESCE(NULLIF(v.whatsapp, ''), v.phone), m.title
    INTO v_vendor_user, v_vendor_phone, v_title
  FROM public.machine_listings m
  JOIN public.vendors v ON v.id = m.vendor_id
  WHERE m.id = NEW.machine_id;

  PERFORM public.enqueue_notification(
    v_vendor_user,
    v_vendor_phone,
    'machine_enquiry',
    'New machine enquiry',
    COALESCE(NEW.buyer_name, 'A buyer') || ' enquired about "' || COALESCE(v_title, 'your machine') || '".',
    '/dashboard?tab=enquiries'
  );
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.trg_fn_notify_machine_enquiry() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_notify_machine_enquiry ON public.machine_enquiries;
CREATE TRIGGER trg_notify_machine_enquiry
  AFTER INSERT ON public.machine_enquiries
  FOR EACH ROW EXECUTE FUNCTION public.trg_fn_notify_machine_enquiry();

-- E) Material enquiry -> notify vendor
CREATE OR REPLACE FUNCTION public.trg_fn_notify_material_enquiry()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_vendor_user UUID;
  v_vendor_phone TEXT;
  v_title TEXT;
BEGIN
  SELECT v.user_id, COALESCE(NULLIF(v.whatsapp, ''), v.phone), m.title
    INTO v_vendor_user, v_vendor_phone, v_title
  FROM public.material_listings m
  JOIN public.vendors v ON v.id = m.vendor_id
  WHERE m.id = NEW.material_id;

  PERFORM public.enqueue_notification(
    v_vendor_user,
    v_vendor_phone,
    'material_enquiry',
    'New material enquiry',
    COALESCE(NEW.buyer_name, 'A buyer') || ' enquired about "' || COALESCE(v_title, 'your listing') || '".',
    '/dashboard?tab=enquiries'
  );
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.trg_fn_notify_material_enquiry() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_notify_material_enquiry ON public.material_enquiries;
CREATE TRIGGER trg_notify_material_enquiry
  AFTER INSERT ON public.material_enquiries
  FOR EACH ROW EXECUTE FUNCTION public.trg_fn_notify_material_enquiry();

-- F) Material order created / updated -> notify vendor or buyer
CREATE OR REPLACE FUNCTION public.trg_fn_notify_material_order()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_vendor_user UUID;
  v_vendor_phone TEXT;
  v_title TEXT;
BEGIN
  SELECT user_id, COALESCE(NULLIF(whatsapp, ''), phone)
    INTO v_vendor_user, v_vendor_phone
  FROM public.vendors
  WHERE id = NEW.vendor_id;

  SELECT title INTO v_title
  FROM public.material_listings
  WHERE id = NEW.material_id;

  IF TG_OP = 'INSERT' THEN
    PERFORM public.enqueue_notification(
      v_vendor_user,
      v_vendor_phone,
      'order_received',
      'New material order',
      'Order placed for "' || COALESCE(v_title, 'a listing') || '" (Qty ' || NEW.quantity || ').',
      '/dashboard?tab=orders'
    );
  ELSIF TG_OP = 'UPDATE' AND NEW.fulfillment_status IS DISTINCT FROM OLD.fulfillment_status THEN
    PERFORM public.enqueue_notification(
      NEW.buyer_id,
      NEW.buyer_phone,
      'order_status_updated',
      'Order status updated',
      'Your order for "' || COALESCE(v_title, 'material') || '" is now ' || COALESCE(NEW.fulfillment_status, 'updated') || '.',
      '/customer-dashboard?tab=orders'
    );
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.trg_fn_notify_material_order() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_notify_material_order ON public.material_orders;
CREATE TRIGGER trg_notify_material_order
  AFTER INSERT OR UPDATE OF fulfillment_status ON public.material_orders
  FOR EACH ROW EXECUTE FUNCTION public.trg_fn_notify_material_order();

-- ─── 5. Enable Realtime for instant in-app bell updates (safe/idempotent) ────

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
    EXCEPTION WHEN duplicate_object THEN
      NULL;
    END;
  END IF;
END $$;

-- ─── 6. Verify ───────────────────────────────────────────────────────────────

SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public' AND table_name = 'notifications';
