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
    match_score: number;
    notified_at: string;
    requirement_id: string;
    seen_at: string | null;
    vendor_id: string;
  };
  Insert: {
    id?: string;
    match_score?: number;
    notified_at?: string;
    requirement_id: string;
    seen_at?: string | null;
    vendor_id: string;
  };
  Update: {
    id?: string;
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

type ExistingVendors = Database["public"]["Tables"]["vendors"];
type CompatibleVendors = Omit<ExistingVendors, "Row" | "Insert" | "Update"> & {
  Row: ExistingVendors["Row"] & { city: string };
  Insert: ExistingVendors["Insert"] & { city?: string };
  Update: ExistingVendors["Update"] & { city?: string };
};

type CompatibleDatabase = Omit<Database, "public"> & {
  public: Omit<Database["public"], "Tables"> & {
    Tables: Omit<Database["public"]["Tables"], "vendors"> & {
      classified_listings: ClassifiedListing;
      requirement_matches: RequirementMatch;
      vendors: CompatibleVendors;
    };
  };
};

// Additive definitions for columns and tables already present in committed migrations.
export const compatibleSupabase = supabase as unknown as SupabaseClient<CompatibleDatabase>;