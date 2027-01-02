import { defineTool, ToolError } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { ENQUIRY_STATUSES } from "@/lib/domain";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "list_enquiries",
  title: "List enquiries",
  description: "List venue enquiries you can see: your own as a customer, or your business's as a venue owner.",
  inputSchema: {
    status: z.enum(ENQUIRY_STATUSES).optional().describe("Only enquiries with this status."),
    limit: z.number().int().min(1).max(100).optional().describe("Maximum rows, default 25."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ status, limit }, ctx) => {
    const supabase = supabaseForUser(ctx);
    let q = supabase
      .from("enquiries")
      .select("id, business_id, venue_id, status, event_type, event_date, guest_count, customer_name, message, response_note, created_at, venues(name)")
      .order("created_at", { ascending: false })
      .limit(limit ?? 25);
    if (status) q = q.eq("status", status);
    const { data, error } = await q;
    if (error) throw new ToolError("Could not load enquiries.");
    const enquiries = (data ?? []).map((e) => ({
      id: e.id,
      business_id: e.business_id,
      venue_name: e.venues?.name ?? "",
      status: e.status,
      event_type: e.event_type,
      event_date: e.event_date,
      guest_count: e.guest_count,
      customer_name: e.customer_name,
      message: e.message,
      response_note: e.response_note,
      created_at: e.created_at,
    }));
    return {
      content: [{ type: "text", text: `${enquiries.length} enquiry(ies).` }],
      structuredContent: { enquiries },
    };
  },
});
