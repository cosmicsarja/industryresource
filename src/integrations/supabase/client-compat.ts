import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { Database, Json } from "@/integrations/supabase/types";

type ClassifiedListing = {
  Row: {
    category_id: string | null;
    contact_name: string | null;
    contact_phone: string | null;
    created_at: string;
    description: string;
    expires_at: string;
    id: string;
    is_active: boolean;
    is_urgent: boolean;
    listing_type: string;
    photo_urls: string[] | null;
    price: number | null;
    price_type: string;
    price_unit: string | null;
    tags: string[] | null;
    title: string;
    updated_at: string;
    vendor_id: string;
    view_count: number;
    zone: string | null;
  };
  Insert: {
    category_id?: string | null;
    contact_name?: string | null;
    contact_phone?: string | null;
    created_at?: string;
    description: string;
    expires_at?: string;
    id?: string;
    is_active?: boolean;
    is_urgent?: boolean;
    listing_type?: string;
    photo_urls?: string[] | null;
    price?: number | null;
    price_type?: string;
    price_unit?: string | null;
    tags?: string[] | null;
    title: string;
    updated_at?: string;
    vendor_id: string;
    view_count?: number;
    zone?: string | null;
  };
  Update: {
    category_id?: string | null;
    contact_name?: string | null;
    contact_phone?: string | null;
    created_at?: string;
    description?: string;
    expires_at?: string;
    id?: string;
    is_active?: boolean;
    is_urgent?: boolean;
    listing_type?: string;
    photo_urls?: string[] | null;
    price?: number | null;
    price_type?: string;
    price_unit?: string | null;
    tags?: string[] | null;
    title?: string;
    updated_at?: string;
    vendor_id?: string;
    view_count?: number;
    zone?: string | null;
  };
  Relationships: [
    {
      foreignKeyName: "classified_listings_category_id_fkey";
      columns: ["category_id"];
      isOneToOne: false;
      referencedRelation: "categories";
      referencedColumns: ["id"];
    },
    {
      foreignKeyName: "classified_listings_vendor_id_fkey";
      columns: ["vendor_id"];
      isOneToOne: false;
      referencedRelation: "vendors";
      referencedColumns: ["id"];
    },
  ];
};

export type ClassifiedListingInsert = ClassifiedListing["Insert"];

type RequirementMatch = {
  Row: {
    id: string;
    match_reasons: string[];
    match_score: number;
    notified_at: string;
    requirement_id: string;
    seen_at: string | null;
    vendor_id: string;
  };
  Insert: {
    id?: string;
    match_reasons?: string[];
    match_score?: number;
    notified_at?: string;
    requirement_id: string;
    seen_at?: string | null;
    vendor_id: string;
  };
  Update: {
    id?: string;
    match_reasons?: string[];
    match_score?: number;
    notified_at?: string;
    requirement_id?: string;
    seen_at?: string | null;
    vendor_id?: string;
  };
  Relationships: [
    {
      foreignKeyName: "requirement_matches_requirement_id_fkey";
      columns: ["requirement_id"];
      isOneToOne: false;
      referencedRelation: "requirements";
      referencedColumns: ["id"];
    },
    {
      foreignKeyName: "requirement_matches_vendor_id_fkey";
      columns: ["vendor_id"];
      isOneToOne: false;
      referencedRelation: "vendors";
      referencedColumns: ["id"];
    },
  ];
};

type ReviewReport = {
  Row: {
    created_at: string;
    details: string | null;
    id: string;
    reason: string;
    reporter_id: string;
    review_id: string;
    status: string;
  };
  Insert: {
    created_at?: string;
    details?: string | null;
    id?: string;
    reason: string;
    reporter_id: string;
    review_id: string;
    status?: string;
  };
  Update: {
    created_at?: string;
    details?: string | null;
    id?: string;
    reason?: string;
    reporter_id?: string;
    review_id?: string;
    status?: string;
  };
  Relationships: [
    {
      foreignKeyName: "review_reports_review_id_fkey";
      columns: ["review_id"];
      isOneToOne: false;
      referencedRelation: "reviews";
      referencedColumns: ["id"];
    },
    {
      foreignKeyName: "review_reports_reporter_id_fkey";
      columns: ["reporter_id"];
      isOneToOne: false;
      referencedRelation: "profiles";
      referencedColumns: ["id"];
    },
  ];
};

type NotificationTable = {
  Row: {
    body: string;
    channel: string;
    created_at: string;
    delivery_status: string;
    event_type: string;
    id: string;
    is_read: boolean;
    link_url: string | null;
    provider_error: string | null;
    provider_message_id: string | null;
    recipient_phone: string | null;
    sent_at: string | null;
    title: string;
    user_id: string;
  };
  Insert: {
    body: string;
    channel?: string;
    created_at?: string;
    delivery_status?: string;
    event_type: string;
    id?: string;
    is_read?: boolean;
    link_url?: string | null;
    provider_error?: string | null;
    provider_message_id?: string | null;
    recipient_phone?: string | null;
    sent_at?: string | null;
    title: string;
    user_id: string;
  };
  Update: {
    is_read?: boolean;
  };
  Relationships: [];
};

type ExistingProfiles = Database["public"]["Tables"]["profiles"];
type CompatibleProfiles = Omit<ExistingProfiles, "Row" | "Insert" | "Update"> & {
  Row: ExistingProfiles["Row"] & {
    notify_in_app: boolean;
    notify_sms: boolean;
    notify_whatsapp: boolean;
  };
  Insert: ExistingProfiles["Insert"] & {
    notify_in_app?: boolean;
    notify_sms?: boolean;
    notify_whatsapp?: boolean;
  };
  Update: ExistingProfiles["Update"] & {
    notify_in_app?: boolean;
    notify_sms?: boolean;
    notify_whatsapp?: boolean;
  };
};

type ExistingReviews = Database["public"]["Tables"]["reviews"];
type CompatibleReviews = Omit<ExistingReviews, "Row" | "Insert" | "Update"> & {
  Row: ExistingReviews["Row"] & {
    enquiry_id: string | null;
    material_order_id: string | null;
    moderation_status: string;
    requirement_id: string | null;
  };
  Insert: ExistingReviews["Insert"] & {
    enquiry_id?: string | null;
    material_order_id?: string | null;
    moderation_status?: string;
    requirement_id?: string | null;
  };
  Update: ExistingReviews["Update"] & {
    enquiry_id?: string | null;
    material_order_id?: string | null;
    moderation_status?: string;
    requirement_id?: string | null;
  };
};

type ExistingVendors = Database["public"]["Tables"]["vendors"];
type CompatibleVendors = Omit<ExistingVendors, "Row" | "Insert" | "Update"> & {
  Row: ExistingVendors["Row"] & { city: string };
  Insert: ExistingVendors["Insert"] & { city?: string };
  Update: ExistingVendors["Update"] & { city?: string };
};

type CompatibleDatabase = Omit<Database, "public"> & {
  public: Omit<Database["public"], "Tables" | "Functions"> & {
    Tables: Omit<Database["public"]["Tables"], "vendors" | "reviews" | "profiles"> & {
      classified_listings: ClassifiedListing;
      notifications: NotificationTable;
      profiles: CompatibleProfiles;
      requirement_matches: RequirementMatch;
      review_reports: ReviewReport;
      reviews: CompatibleReviews;
      vendors: CompatibleVendors;
    };
    Functions: Database["public"]["Functions"] & {
      search_vendors_by_capability: {
        Args: {
          capability_query?: string | null;
          filter_category?: string | null;
          filter_zone?: string | null;
          min_machine_qty?: number | null;
        };
        Returns: ExistingVendors["Row"][];
      };
    };
  };
};

// Additive definitions for columns and tables already present in committed migrations.
export const compatibleSupabase = supabase as unknown as SupabaseClient<CompatibleDatabase>;