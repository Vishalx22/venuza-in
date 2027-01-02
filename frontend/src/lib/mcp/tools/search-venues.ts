import { defineTool, ToolError } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "search_venues",
  title: "Search venues",
  description: "Search published Venuza venues by text, locality and guest count.",
  inputSchema: {
    query: z.string().max(100).optional().describe("Text to match in venue name."),
    locality: z.string().max(80).optional().describe("Locality, e.g. Hinjewadi."),
    min_guests: z.number().int().min(1).max(10000).optional().describe("Minimum guests the venue must hold."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ query, locality, min_guests }, ctx) => {
    const supabase = supabaseForUser(ctx);
    let q = supabase
      .from("venues")
      .select("id, name, slug, venue_type, min_capacity, max_capacity, indicative_price_min, indicative_price_max, currency_code, branches!inner(locality, city), businesses!inner(verification_status, status)")
      .eq("publication_status", "published")
      .eq("businesses.verification_status", "approved")
      .eq("businesses.status", "active")
      .limit(25);
    if (locality) q = q.ilike("branches.locality", locality.replace(/[%_]/g, ""));
    if (min_guests) q = q.gte("max_capacity", min_guests);
    if (query) q = q.ilike("name", `%${query.replace(/[%_,]/g, "")}%`);
    const { data, error } = await q;
    if (error) throw new ToolError("Could not search venues.");
    const loc = locality?.toLowerCase();
    const venues = (data ?? [])
      .filter((v) => !loc || (v.branches?.locality ?? "").toLowerCase() === loc)
      .map((v) => ({
        id: v.id,
        name: v.name,
        slug: v.slug,
        venue_type: v.venue_type,
        min_capacity: v.min_capacity,
        max_capacity: v.max_capacity,
        price_min: v.indicative_price_min === null ? null : Number(v.indicative_price_min),
        price_max: v.indicative_price_max === null ? null : Number(v.indicative_price_max),
        currency: v.currency_code,
        locality: v.branches?.locality ?? "",
        city: v.branches?.city ?? "",
      }));
    return {
      content: [{ type: "text", text: `${venues.length} venue(s) found.` }],
      structuredContent: { venues },
    };
  },
});
