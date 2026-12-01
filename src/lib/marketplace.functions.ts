import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { createEnquirySchema } from "./domain";

const searchVenuesInput = z.object({
  q: z.string().optional(),
  locality: z.string().optional(),
  venue_type: z.string().optional(),
  event_type: z.string().optional(),
  min_guests: z.coerce.number().int().nonnegative().optional(),
  max_price: z.coerce.number().nonnegative().optional(),
  amenity_code: z.string().optional(),
  featured_only: z.boolean().optional(),
});

export const listPublishedVenues = createServerFn({ method: "GET" })
  .inputValidator((data: z.input<typeof searchVenuesInput> | undefined) =>
    searchVenuesInput.parse(data ?? {}),
  )
  .handler(async ({ data }) => {
    const { createServerPublicClient } = await import("./venuza.server");
    const supabase = createServerPublicClient();

    let query = supabase
      .from("venues")
      .select(
        "id, name, slug, description, venue_type, event_types, min_capacity, max_capacity, currency_code, indicative_price_min, indicative_price_max, cover_image_key, is_featured, branch_id, business_id, branches(id, name, locality, city, address_line_1), businesses(id, display_name, verification_status), venue_amenities(amenity_id, amenities(id, code, name))",
      )
      .eq("publication_status", "published")
      .order("is_featured", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(50);

    if (data.venue_type && data.venue_type !== "all") {
      query = query.eq("venue_type", data.venue_type);
    }
    if (data.featured_only) {
      query = query.eq("is_featured", true);
    }
    if (data.min_guests && data.min_guests > 0) {
      query = query.gte("max_capacity", data.min_guests);
    }
    if (data.max_price && data.max_price > 0) {
      query = query.lte("indicative_price_min", data.max_price);
    }

    const { data: rows, error } = await query;
    if (error) throw new Error(error.message);

    const qLower = data.q?.trim().toLowerCase() ?? "";
    const locLower = data.locality && data.locality !== "all" ? data.locality.toLowerCase() : "";
    const eventType = data.event_type && data.event_type !== "all" ? data.event_type : "";
    const amenityCode = data.amenity_code && data.amenity_code !== "all" ? data.amenity_code : "";

    return (rows ?? []).filter((v) => {
      if (v.businesses?.verification_status !== "approved") return false;
      if (locLower && (v.branches?.locality ?? "").toLowerCase() !== locLower) return false;
      if (eventType && !v.event_types.includes(eventType)) return false;
      if (amenityCode) {
        const hasAmenity = (v.venue_amenities ?? []).some((va) => va.amenities?.code === amenityCode);
        if (!hasAmenity) return false;
      }
      if (qLower) {
        const hay = [
          v.name,
          v.description,
          v.venue_type,
          v.branches?.locality ?? "",
          v.branches?.city ?? "",
          v.businesses?.display_name ?? "",
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(qLower)) return false;
      }
      return true;
    });
  });

export const getPublishedVenueBySlug = createServerFn({ method: "GET" })
  .inputValidator((data: { slug: string }) => z.object({ slug: z.string().min(1) }).parse(data))
  .handler(async ({ data }) => {
    const { createServerPublicClient } = await import("./venuza.server");
    const supabase = createServerPublicClient();

    const { data: venue, error } = await supabase
      .from("venues")
      .select(
        "id, name, slug, description, venue_type, event_types, min_capacity, max_capacity, currency_code, indicative_price_min, indicative_price_max, cover_image_key, is_featured, publication_status, branch_id, business_id, branches(id, name, locality, address_line_1, city, state, postal_code, phone), businesses(id, display_name, legal_name, verification_status), venue_amenities(amenities(id, code, name, category)), venue_packages(id, name, description, price_amount, currency_code, guest_limit, active), availability_blocks(id, start_date, end_date, block_type, note)",
      )
      .eq("slug", data.slug)
      .eq("publication_status", "published")
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!venue) return null;
    return venue;
  });

export const listPublicCatalog = createServerFn({ method: "GET" }).handler(async () => {
  const { createServerPublicClient } = await import("./venuza.server");
  const supabase = createServerPublicClient();
  const [{ data: amenities }, { data: plans }] = await Promise.all([
    supabase.from("amenities").select("id, code, name, category").eq("active", true).order("name"),
    supabase.from("subscription_plans").select("*").eq("active", true).order("sort_order"),
  ]);
  return { amenities: amenities ?? [], plans: plans ?? [] };
});

export const getMyAccountContext = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const [{ data: profile }, { data: rolesRows }, { data: memberRows }] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
      supabase.from("user_roles").select("role").eq("user_id", userId),
      supabase
        .from("business_members")
        .select("business_id, member_role, status, businesses(id, display_name, verification_status, status)")
        .eq("user_id", userId)
        .eq("status", "active"),
    ]);
    return {
      userId,
      profile,
      roles: (rolesRows ?? []).map((r) => r.role),
      memberships: memberRows ?? [],
    };
  });

export const submitEnquiry = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: z.input<typeof createEnquirySchema>) => createEnquirySchema.parse(data))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: venue, error: venueErr } = await supabase
      .from("venues")
      .select("id, business_id, branch_id, publication_status")
      .eq("id", data.venue_id)
      .eq("publication_status", "published")
      .maybeSingle();

    if (venueErr || !venue) {
      throw new Error("This venue is currently not accepting public enquiries.");
    }

    const { data: enquiry, error: insErr } = await supabase
      .from("enquiries")
      .insert({
        business_id: venue.business_id,
        branch_id: venue.branch_id,
        venue_id: venue.id,
        customer_id: userId,
        customer_name: data.customer_name,
        customer_email: data.customer_email,
        customer_phone: data.customer_phone,
        event_type: data.event_type,
        event_date: data.event_date && data.event_date.length > 0 ? data.event_date : null,
        date_flexible: data.date_flexible,
        guest_count: data.guest_count,
        budget_min: data.budget_min && data.budget_min > 0 ? data.budget_min : null,
        budget_max: data.budget_max && data.budget_max > 0 ? data.budget_max : null,
        currency_code: "INR",
        message: data.message,
        status: "submitted",
      })
      .select("id, status, created_at")
      .single();

    if (insErr || !enquiry) {
      throw new Error(insErr?.message ?? "Failed to submit enquiry.");
    }

    await supabase.from("enquiry_status_history").insert({
      business_id: venue.business_id,
      enquiry_id: enquiry.id,
      from_status: null,
      to_status: "submitted",
      changed_by: userId,
      note: "Enquiry submitted from Customer Marketplace.",
    });

    return enquiry;
  });

export const listMyCustomerData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const [{ data: enquiries }, { data: favourites }] = await Promise.all([
      supabase
        .from("enquiries")
        .select(
          "id, event_type, event_date, date_flexible, guest_count, budget_min, budget_max, message, status, created_at, venues(id, name, slug, cover_image_key), branches(name, locality, city), businesses(display_name), enquiry_status_history(id, from_status, to_status, note, changed_at)",
        )
        .eq("customer_id", userId)
        .order("created_at", { ascending: false })
        .limit(50),
      supabase
        .from("favourites")
        .select(
          "venue_id, created_at, venues(id, name, slug, venue_type, min_capacity, max_capacity, indicative_price_min, indicative_price_max, cover_image_key, branches(locality, city))",
        )
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(50),
    ]);
    return {
      enquiries: enquiries ?? [],
      favourites: favourites ?? [],
    };
  });

export const toggleFavouriteVenue = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { venue_id: string }) => z.object({ venue_id: z.string().uuid() }).parse(data))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: existing } = await supabase
      .from("favourites")
      .select("venue_id")
      .eq("user_id", userId)
      .eq("venue_id", data.venue_id)
      .maybeSingle();

    if (existing) {
      await supabase.from("favourites").delete().eq("user_id", userId).eq("venue_id", data.venue_id);
      return { saved: false };
    }
    await supabase.from("favourites").insert({ user_id: userId, venue_id: data.venue_id });
    return { saved: true };
  });