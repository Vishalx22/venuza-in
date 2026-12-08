import { auth, defineMcp } from "@lovable.dev/mcp-js";
import searchVenues from "./tools/search-venues";
import listEnquiries from "./tools/list-enquiries";
import updateEnquiryStatus from "./tools/update-enquiry-status";

// Vite inlines the stable ref; the published SUPABASE_URL may be a proxy.
const projectRef = import.meta.env["VITE_SUPABASE_PROJECT_ID"] ?? "project-ref-unset";

export default defineMcp({
  name: "venuza-in",
  title: "Venuza In",
  version: "0.1.0",
  instructions:
    "Tools for Venuza, a Pune venue marketplace. Search published venues, list the enquiries you can see, and (for venue owners) update enquiry status. All actions run as the signed-in Venuza user.",
  auth: auth.oauth.issuer({
    issuer: `https://${projectRef}.supabase.co/auth/v1`,
    acceptedAudiences: "authenticated",
  }),
  tools: [searchVenues, listEnquiries, updateEnquiryStatus],
});
