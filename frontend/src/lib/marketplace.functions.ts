import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { createEnquirySchema } from "./domain";

function apiBaseUrl(): string {
  return (
    process.env.VITE_API_BASE_URL ||
    process.env.API_BASE_URL ||
    "http://localhost:8000"
  ).replace(/\/+$/, "");
}

async function fetchApi<T>(path: string): Promise<T> {
  const response = await fetch(path, { signal: AbortSignal.timeout(15_000) });
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { detail?: string } | null;
    throw new Error(body?.detail ?? "The request could not be completed.");
  }
  return response.json() as Promise<T>;
}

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
    const params = new URLSearchParams();
    if (data.q) params.set("q", data.q);
    if (data.locality) params.set("locality", data.locality);
    if (data.venue_type) params.set("venue_type", data.venue_type);
    if (data.event_type) params.set("event_type", data.event_type);
    if (data.featured_only) params.set("featured_only", "true");
    const suffix = params.size > 0 ? `?${params.toString()}` : "";
    return fetchApi(`${apiBaseUrl()}/api/v1/marketplace/venues${suffix}`);
  });

export const getPublishedVenueBySlug = createServerFn({ method: "GET" })
  .inputValidator((data: { slug: string }) => z.object({ slug: z.string().min(1) }).parse(data))
  .handler(async ({ data }) => {
    try {
      return await fetchApi(`${apiBaseUrl()}/api/v1/marketplace/venues/${encodeURIComponent(data.slug)}`);
    } catch (error) {
      if (error instanceof Error && error.message === "Venue not found") return null;
      throw error;
    }
  });

export const listPublicCatalog = createServerFn({ method: "GET" }).handler(async () => {
  return fetchApi(`${apiBaseUrl()}/api/v1/marketplace/catalog`);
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