export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      amenities: {
        Row: {
          active: boolean
          category: string
          code: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          category?: string
          code: string
          id?: string
          name: string
        }
        Update: {
          active?: boolean
          category?: string
          code?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      audit_logs: {
        Row: {
          action: string
          actor_email: string
          actor_user_id: string | null
          business_id: string | null
          created_at: string
          details: NonNullable<Json>
          id: string
          outcome: string
          target_id: string
          target_type: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_email?: string
          actor_user_id?: string | null
          business_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          outcome?: string
          target_id: string
          target_type: string
        }
        Update: {
          action?: string
          actor_email?: string
          actor_user_id?: string | null
          business_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          outcome?: string
          target_id?: string
          target_type?: string
        }
        Relationships: []
      }
      availability_blocks: {
        Row: {
          block_type: Database["public"]["Enums"]["availability_block_type"]
          business_id: string
          created_at: string
          end_date: string
          id: string
          note: string
          start_date: string
          venue_id: string
        }
        ComputedFields: never
        Insert: {
          block_type?: Database["public"]["Enums"]["availability_block_type"]
          business_id: string
          created_at?: string
          end_date: string
          id?: string
          note?: string
          start_date: string
          venue_id: string
        }
        Update: {
          block_type?: Database["public"]["Enums"]["availability_block_type"]
          business_id?: string
          created_at?: string
          end_date?: string
          id?: string
          note?: string
          start_date?: string
          venue_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "availability_blocks_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "availability_blocks_venue_id_fkey"
            columns: ["venue_id"]
            isOneToOne: false
            referencedRelation: "venues"
            referencedColumns: ["id"]
          },
        ]
      }
      branches: {
        Row: {
          address_line_1: string
          business_id: string
          city: string
          created_at: string
          id: string
          locality: string
          name: string
          phone: string
          postal_code: string
          state: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address_line_1?: string
          business_id: string
          city?: string
          created_at?: string
          id?: string
          locality?: string
          name: string
          phone?: string
          postal_code?: string
          state?: string
          status?: string
          updated_at?: string
        }
        Update: {
          address_line_1?: string
          business_id?: string
          city?: string
          created_at?: string
          id?: string
          locality?: string
          name?: string
          phone?: string
          postal_code?: string
          state?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "branches_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      business_members: {
        Row: {
          business_id: string
          created_at: string
          id: string
          member_role: Database["public"]["Enums"]["business_member_role"]
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          id?: string
          member_role?: Database["public"]["Enums"]["business_member_role"]
          status?: string
          user_id: string
        }
        Update: {
          business_id?: string
          created_at?: string
          id?: string
          member_role?: Database["public"]["Enums"]["business_member_role"]
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_members_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "business_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      businesses: {
        Row: {
          city: string
          contact_email: string
          contact_phone: string
          created_at: string
          description: string
          display_name: string
          gst_or_reg_number: string
          id: string
          legal_name: string
          locality: string
          slug: string
          status: Database["public"]["Enums"]["business_status"]
          updated_at: string
          verification_notes: string
          verification_status: Database["public"]["Enums"]["verification_status"]
          verified_at: string | null
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          city?: string
          contact_email?: string
          contact_phone?: string
          created_at?: string
          description?: string
          display_name: string
          gst_or_reg_number?: string
          id?: string
          legal_name: string
          locality?: string
          slug: string
          status?: Database["public"]["Enums"]["business_status"]
          updated_at?: string
          verification_notes?: string
          verification_status?: Database["public"]["Enums"]["verification_status"]
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          city?: string
          contact_email?: string
          contact_phone?: string
          created_at?: string
          description?: string
          display_name?: string
          gst_or_reg_number?: string
          id?: string
          legal_name?: string
          locality?: string
          slug?: string
          status?: Database["public"]["Enums"]["business_status"]
          updated_at?: string
          verification_notes?: string
          verification_status?: Database["public"]["Enums"]["verification_status"]
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: []
      }
      enquiries: {
        Row: {
          branch_id: string
          budget_max: number | null
          budget_min: number | null
          business_id: string
          created_at: string
          currency_code: string
          customer_email: string
          customer_id: string | null
          customer_name: string
          customer_phone: string
          date_flexible: boolean
          event_date: string | null
          event_type: string
          guest_count: number
          id: string
          message: string
          response_note: string
          status: Database["public"]["Enums"]["enquiry_status"]
          updated_at: string
          venue_id: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          budget_max?: number | null
          budget_min?: number | null
          business_id: string
          created_at?: string
          currency_code?: string
          customer_email: string
          customer_id?: string | null
          customer_name: string
          customer_phone: string
          date_flexible?: boolean
          event_date?: string | null
          event_type: string
          guest_count: number
          id?: string
          message?: string
          response_note?: string
          status?: Database["public"]["Enums"]["enquiry_status"]
          updated_at?: string
          venue_id: string
        }
        Update: {
          branch_id?: string
          budget_max?: number | null
          budget_min?: number | null
          business_id?: string
          created_at?: string
          currency_code?: string
          customer_email?: string
          customer_id?: string | null
          customer_name?: string
          customer_phone?: string
          date_flexible?: boolean
          event_date?: string | null
          event_type?: string
          guest_count?: number
          id?: string
          message?: string
          response_note?: string
          status?: Database["public"]["Enums"]["enquiry_status"]
          updated_at?: string
          venue_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "enquiries_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enquiries_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enquiries_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enquiries_venue_id_fkey"
            columns: ["venue_id"]
            isOneToOne: false
            referencedRelation: "venues"
            referencedColumns: ["id"]
          },
        ]
      }
      enquiry_status_history: {
        Row: {
          business_id: string
          changed_at: string
          changed_by: string | null
          enquiry_id: string
          from_status: Database["public"]["Enums"]["enquiry_status"] | null
          id: string
          note: string
          to_status: Database["public"]["Enums"]["enquiry_status"]
        }
        ComputedFields: never
        Insert: {
          business_id: string
          changed_at?: string
          changed_by?: string | null
          enquiry_id: string
          from_status?: Database["public"]["Enums"]["enquiry_status"] | null
          id?: string
          note?: string
          to_status: Database["public"]["Enums"]["enquiry_status"]
        }
        Update: {
          business_id?: string
          changed_at?: string
          changed_by?: string | null
          enquiry_id?: string
          from_status?: Database["public"]["Enums"]["enquiry_status"] | null
          id?: string
          note?: string
          to_status?: Database["public"]["Enums"]["enquiry_status"]
        }
        Relationships: [
          {
            foreignKeyName: "enquiry_status_history_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enquiry_status_history_changed_by_fkey"
            columns: ["changed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enquiry_status_history_enquiry_id_fkey"
            columns: ["enquiry_id"]
            isOneToOne: false
            referencedRelation: "enquiries"
            referencedColumns: ["id"]
          },
        ]
      }
      favourites: {
        Row: {
          created_at: string
          user_id: string
          venue_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          user_id: string
          venue_id: string
        }
        Update: {
          created_at?: string
          user_id?: string
          venue_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favourites_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "favourites_venue_id_fkey"
            columns: ["venue_id"]
            isOneToOne: false
            referencedRelation: "venues"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_transactions: {
        Row: {
          amount: number
          business_id: string
          created_at: string
          currency_code: string
          id: string
          provider: string
          provider_order_id: string
          provider_payment_id: string | null
          status: string
          subscription_id: string
          verified_at: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          business_id: string
          created_at?: string
          currency_code?: string
          id?: string
          provider?: string
          provider_order_id: string
          provider_payment_id?: string | null
          status?: string
          subscription_id: string
          verified_at?: string | null
        }
        Update: {
          amount?: number
          business_id?: string
          created_at?: string
          currency_code?: string
          id?: string
          provider?: string
          provider_order_id?: string
          provider_payment_id?: string | null
          status?: string
          subscription_id?: string
          verified_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payment_transactions_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_transactions_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          full_name: string
          id: string
          phone: string
          preferred_contact_method: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          full_name?: string
          id: string
          phone?: string
          preferred_contact_method?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          phone?: string
          preferred_contact_method?: string
          updated_at?: string
        }
        Relationships: []
      }
      subscription_plans: {
        Row: {
          active: boolean
          analytics_access: boolean
          billing_interval: string
          branch_limit: number
          code: string
          created_at: string
          currency_code: string
          description: string
          featured_listing_access: boolean
          id: string
          name: string
          price_amount: number
          sort_order: number
          staff_limit: number
          updated_at: string
          venue_limit: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          analytics_access?: boolean
          billing_interval?: string
          branch_limit?: number
          code: string
          created_at?: string
          currency_code?: string
          description?: string
          featured_listing_access?: boolean
          id?: string
          name: string
          price_amount?: number
          sort_order?: number
          staff_limit?: number
          updated_at?: string
          venue_limit?: number
        }
        Update: {
          active?: boolean
          analytics_access?: boolean
          billing_interval?: string
          branch_limit?: number
          code?: string
          created_at?: string
          currency_code?: string
          description?: string
          featured_listing_access?: boolean
          id?: string
          name?: string
          price_amount?: number
          sort_order?: number
          staff_limit?: number
          updated_at?: string
          venue_limit?: number
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          business_id: string
          created_at: string
          current_period_end: string
          current_period_start: string
          grace_until: string | null
          id: string
          notes: string
          override_branch_limit: number | null
          override_venue_limit: number | null
          plan_id: string
          starts_at: string
          status: Database["public"]["Enums"]["subscription_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          current_period_end?: string
          current_period_start?: string
          grace_until?: string | null
          id?: string
          notes?: string
          override_branch_limit?: number | null
          override_venue_limit?: number | null
          plan_id: string
          starts_at?: string
          status?: Database["public"]["Enums"]["subscription_status"]
          updated_at?: string
        }
        Update: {
          business_id?: string
          created_at?: string
          current_period_end?: string
          current_period_start?: string
          grace_until?: string | null
          id?: string
          notes?: string
          override_branch_limit?: number | null
          override_venue_limit?: number | null
          plan_id?: string
          starts_at?: string
          status?: Database["public"]["Enums"]["subscription_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "subscription_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      venue_amenities: {
        Row: {
          amenity_id: string
          venue_id: string
        }
        ComputedFields: never
        Insert: {
          amenity_id: string
          venue_id: string
        }
        Update: {
          amenity_id?: string
          venue_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "venue_amenities_amenity_id_fkey"
            columns: ["amenity_id"]
            isOneToOne: false
            referencedRelation: "amenities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "venue_amenities_venue_id_fkey"
            columns: ["venue_id"]
            isOneToOne: false
            referencedRelation: "venues"
            referencedColumns: ["id"]
          },
        ]
      }
      venue_packages: {
        Row: {
          active: boolean
          business_id: string
          created_at: string
          currency_code: string
          description: string
          guest_limit: number
          id: string
          name: string
          price_amount: number
          venue_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          business_id: string
          created_at?: string
          currency_code?: string
          description?: string
          guest_limit?: number
          id?: string
          name: string
          price_amount: number
          venue_id: string
        }
        Update: {
          active?: boolean
          business_id?: string
          created_at?: string
          currency_code?: string
          description?: string
          guest_limit?: number
          id?: string
          name?: string
          price_amount?: number
          venue_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "venue_packages_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "venue_packages_venue_id_fkey"
            columns: ["venue_id"]
            isOneToOne: false
            referencedRelation: "venues"
            referencedColumns: ["id"]
          },
        ]
      }
      venues: {
        Row: {
          branch_id: string
          business_id: string
          cover_image_key: string
          created_at: string
          currency_code: string
          description: string
          event_types: string[]
          id: string
          indicative_price_max: number
          indicative_price_min: number
          is_featured: boolean
          max_capacity: number
          min_capacity: number
          moderation_notes: string
          name: string
          publication_status: Database["public"]["Enums"]["publication_status"]
          slug: string
          updated_at: string
          venue_type: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          business_id: string
          cover_image_key?: string
          created_at?: string
          currency_code?: string
          description?: string
          event_types?: string[]
          id?: string
          indicative_price_max?: number
          indicative_price_min?: number
          is_featured?: boolean
          max_capacity?: number
          min_capacity?: number
          moderation_notes?: string
          name: string
          publication_status?: Database["public"]["Enums"]["publication_status"]
          slug: string
          updated_at?: string
          venue_type?: string
        }
        Update: {
          branch_id?: string
          business_id?: string
          cover_image_key?: string
          created_at?: string
          currency_code?: string
          description?: string
          event_types?: string[]
          id?: string
          indicative_price_max?: number
          indicative_price_min?: number
          is_featured?: boolean
          max_capacity?: number
          min_capacity?: number
          moderation_notes?: string
          name?: string
          publication_status?: Database["public"]["Enums"]["publication_status"]
          slug?: string
          updated_at?: string
          venue_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "venues_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "venues_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      user_business_ids: { Args: Record<PropertyKey, never>; Returns: string[] }
    }
    Enums: {
      app_role: "superadmin" | "owner" | "branch_manager" | "staff" | "customer"
      availability_block_type: "owner_hold" | "maintenance" | "tentative_event"
      business_member_role:
        | "owner"
        | "business_admin"
        | "branch_manager"
        | "staff"
      business_status: "active" | "suspended"
      enquiry_status:
        | "submitted"
        | "viewed"
        | "responded"
        | "site_visit_requested"
        | "negotiation"
        | "booking_confirmed"
        | "closed"
      publication_status:
        | "draft"
        | "pending_review"
        | "published"
        | "rejected"
        | "suspended"
      subscription_status:
        | "trial"
        | "active"
        | "past_due"
        | "grace_period"
        | "expired"
        | "cancelled"
        | "suspended"
      verification_status:
        | "pending"
        | "approved"
        | "rejected"
        | "changes_requested"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["superadmin", "owner", "branch_manager", "staff", "customer"],
      availability_block_type: ["owner_hold", "maintenance", "tentative_event"],
      business_member_role: [
        "owner",
        "business_admin",
        "branch_manager",
        "staff",
      ],
      business_status: ["active", "suspended"],
      enquiry_status: [
        "submitted",
        "viewed",
        "responded",
        "site_visit_requested",
        "negotiation",
        "booking_confirmed",
        "closed",
      ],
      publication_status: [
        "draft",
        "pending_review",
        "published",
        "rejected",
        "suspended",
      ],
      subscription_status: [
        "trial",
        "active",
        "past_due",
        "grace_period",
        "expired",
        "cancelled",
        "suspended",
      ],
      verification_status: [
        "pending",
        "approved",
        "rejected",
        "changes_requested",
      ],
    },
  },
} as const
