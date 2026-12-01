import { describe, expect, it } from "vitest";
import {
  canCreateBranch,
  canCreateVenue,
  canTransitionEnquiryStatus,
  createEnquirySchema,
  evaluateEntitlements,
  formatINR,
} from "@/lib/domain";

describe("Venuza subscription entitlements", () => {
  it("enforces Starter plan 1-branch limit", () => {
    const ent = evaluateEntitlements({
      subscriptionStatus: "active",
      planBranchLimit: 1,
      planVenueLimit: 2,
      planStaffLimit: 2,
      analyticsAccess: false,
      featuredListingAccess: false,
    });
    expect(canCreateBranch(0, ent).allowed).toBe(true);
    const denied = canCreateBranch(1, ent);
    expect(denied.allowed).toBe(false);
    expect(denied.reason).toContain("1/1");
  });

  it("allows Superadmin override to raise branch limit above plan default", () => {
    const ent = evaluateEntitlements({
      subscriptionStatus: "active",
      planBranchLimit: 1,
      planVenueLimit: 2,
      planStaffLimit: 2,
      overrideBranchLimit: 4,
      analyticsAccess: false,
      featuredListingAccess: false,
    });
    expect(ent.branchLimit).toBe(4);
    expect(canCreateBranch(3, ent).allowed).toBe(true);
    expect(canCreateBranch(4, ent).allowed).toBe(false);
  });

  it("blocks creating branches or venues when subscription is expired", () => {
    const ent = evaluateEntitlements({
      subscriptionStatus: "expired",
      planBranchLimit: 5,
      planVenueLimit: 15,
      planStaffLimit: 10,
      analyticsAccess: true,
      featuredListingAccess: true,
    });
    expect(ent.isActive).toBe(false);
    expect(ent.analyticsAccess).toBe(false);
    expect(canCreateBranch(0, ent).allowed).toBe(false);
    expect(canCreateVenue(0, ent).allowed).toBe(false);
  });
});

describe("Venuza 7-stage enquiry lifecycle", () => {
  it("permits valid forward transitions and blocks skipping directly from submitted to booking_confirmed", () => {
    expect(canTransitionEnquiryStatus("submitted", "responded")).toBe(true);
    expect(canTransitionEnquiryStatus("responded", "site_visit_requested")).toBe(true);
    expect(canTransitionEnquiryStatus("negotiation", "booking_confirmed")).toBe(true);
    expect(canTransitionEnquiryStatus("submitted", "booking_confirmed")).toBe(false);
    expect(canTransitionEnquiryStatus("closed", "responded")).toBe(false);
  });
});

describe("Venuza enquiry form validation & INR formatting", () => {
  it("rejects min budget exceeding max budget and missing non-flexible date", () => {
    const badBudget = createEnquirySchema.safeParse({
      venue_id: "11111111-1111-4111-8111-111111111111",
      customer_name: "Priya Sharma",
      customer_email: "priya@venuza.in",
      customer_phone: "+91 98220 44112",
      event_type: "Engagement",
      event_date: "2027-02-14",
      date_flexible: false,
      guest_count: 150,
      budget_min: 300000,
      budget_max: 100000,
      message: "",
    });
    expect(badBudget.success).toBe(false);

    const missingDate = createEnquirySchema.safeParse({
      venue_id: "11111111-1111-4111-8111-111111111111",
      customer_name: "Priya Sharma",
      customer_email: "priya@venuza.in",
      customer_phone: "+91 98220 44112",
      event_type: "Engagement",
      date_flexible: false,
      guest_count: 150,
      message: "",
    });
    expect(missingDate.success).toBe(false);
  });

  it("formats INR values using Indian numbering", () => {
    expect(formatINR(180000)).toContain("1,80,000");
    expect(formatINR(999)).toContain("999");
  });
});