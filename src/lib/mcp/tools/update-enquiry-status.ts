import { defineTool, ToolError } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { canTransitionEnquiryStatus, ENQUIRY_STATUSES, type EnquiryStatus } from "@/lib/domain";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "update_enquiry_status",
  title: "Update enquiry status",
  description: "Move one of your business's enquiries to a new status, with an optional note to the customer.",
  inputSchema: {
    enquiry_id: z.string().uuid().describe("Enquiry ID from list_enquiries."),
    to_status: z.enum(ENQUIRY_STATUSES).describe("New status."),
    note: z.string().trim().max(1000).optional().describe("Response note."),
  },
  annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  handler: async ({ enquiry_id, to_status, note }, ctx) => {
    const supabase = supabaseForUser(ctx);
    const userId = ctx.getUserId();
    const { data: current } = await supabase
      .from("enquiries")
      .select("id, status, business_id")
      .eq("id", enquiry_id)
      .maybeSingle();
    if (!current) throw new ToolError("Enquiry not found.");
    const { data: member } = await supabase
      .from("business_members")
      .select("business_id")
      .eq("business_id", current.business_id)
      .eq("user_id", userId ?? "")
      .eq("status", "active")
      .maybeSingle();
    if (!member) throw new ToolError("Only the venue's business team can update this enquiry.");
    if (!canTransitionEnquiryStatus(current.status as EnquiryStatus, to_status)) {
      throw new ToolError(`Cannot move an enquiry from "${current.status}" to "${to_status}".`);
    }
    const { error } = await supabase
      .from("enquiries")
      .update({ status: to_status, response_note: note ?? "" })
      .eq("id", current.id);
    if (error) throw new ToolError("Could not update the enquiry.");
    return {
      content: [{ type: "text", text: `Enquiry moved to ${to_status}.` }],
      structuredContent: { id: current.id, status: to_status },
    };
  },
});
