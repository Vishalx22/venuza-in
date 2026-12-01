import { z } from "zod";

export const PUNE_LOCALITIES = [
  "Baner",
  "Koregaon Park",
  "Wakad",
  "Hinjewadi",
  "Kharadi",
  "Viman Nagar",
  "Kothrud",
  "Aundh",
  "Pimple Saudagar",
  "Hadapsar",
] as const;

export const VENUE_TYPES = [
  "Banquet Hall",
  "Lawn & Courtyard",
  "Wedding Lawn",
  "Rooftop & Terrace",
  "Conference & Banquet",
  "Boutique Hotel",
] as const;

export const EVENT_TYPES = [
  "Wedding",
  "Reception",
  "Engagement",
  "Sangeet",
  "Corporate",
  "Conference",
  "Cocktail Party",
  "Birthday",
  "Anniversary",
  "Other",
] as const;

export const ENQUIRY_STATUSES = [
  "submitted",
  "viewed",
  "responded",
  "site_visit_requested",
  "negotiation",
  "booking_confirmed",
  "closed",
] as const;

export type EnquiryStatus = (typeof ENQUIRY_STATUSES)[number];

export const ENQUIRY_STATUS_LABELS: Record<EnquiryStatus, string> = {
  submitted: "Submitted",
  viewed: "Viewed",
  responded: "Responded",
  site_visit_requested: "Site Visit Requested",
  negotiation: "Negotiation",
  booking_confirmed: "Booking Confirmed (Owner Reported)",
  closed: "Rejected / Closed",
};

export const ALLOWED_ENQUIRY_TRANSITIONS: Record<EnquiryStatus, readonly EnquiryStatus[]> = {
  submitted: ["viewed", "responded", "site_visit_requested", "closed"],
  viewed: ["responded", "site_visit_requested", "negotiation", "closed"],
  responded: ["site_visit_requested", "negotiation", "booking_confirmed", "closed"],
  site_visit_requested: ["responded", "negotiation", "booking_confirmed", "closed"],
  negotiation: ["site_visit_requested", "booking_confirmed", "closed"],
  booking_confirmed: ["closed"],
  closed: [],
};

export function canTransitionEnquiryStatus(from: EnquiryStatus, to: EnquiryStatus): boolean {
  if (from === to) return false;
  return ALLOWED_ENQUIRY_TRANSITIONS[from].includes(to);
}

export interface EntitlementInput {
  subscriptionStatus: string;
  planBranchLimit: number;
  planVenueLimit: number;
  planStaffLimit: number;
  overrideBranchLimit?: number | null;
  overrideVenueLimit?: number | null;
  analyticsAccess: boolean;
  featuredListingAccess: boolean;
}

export interface EffectiveEntitlements {
  isActive: boolean;
  branchLimit: number;
  venueLimit: number;
  staffLimit: number;
  analyticsAccess: boolean;
  featuredListingAccess: boolean;
}

export function evaluateEntitlements(input: EntitlementInput | null): EffectiveEntitlements {
  if (!input) {
    return {
      isActive: false,
      branchLimit: 1,
      venueLimit: 1,
      staffLimit: 1,
      analyticsAccess: false,
      featuredListingAccess: false,
    };
  }
  const activeStatuses = new Set(["trial", "active", "grace_period"]);
  const isActive = activeStatuses.has(input.subscriptionStatus);
  return {
    isActive,
    branchLimit: Math.max(1, input.overrideBranchLimit ?? input.planBranchLimit),
    venueLimit: Math.max(1, input.overrideVenueLimit ?? input.planVenueLimit),
    staffLimit: Math.max(1, input.planStaffLimit),
    analyticsAccess: isActive && input.analyticsAccess,
    featuredListingAccess: isActive && input.featuredListingAccess,
  };
}

export function canCreateBranch(
  currentBranchCount: number,
  entitlements: EffectiveEntitlements,
): { allowed: boolean; reason?: string } {
  if (!entitlements.isActive) {
    return {
      allowed: false,
      reason: "Your subscription is not active. Renew or upgrade your plan to add new branches.",
    };
  }
  if (currentBranchCount >= entitlements.branchLimit) {
    return {
      allowed: false,
      reason: `Branch limit reached (${currentBranchCount}/${entitlements.branchLimit}). Upgrade your subscription plan to add more branches.`,
    };
  }
  return { allowed: true };
}

export function canCreateVenue(
  currentVenueCount: number,
  entitlements: EffectiveEntitlements,
): { allowed: boolean; reason?: string } {
  if (!entitlements.isActive) {
    return {
      allowed: false,
      reason: "Your subscription is not active. Renew or upgrade your plan to add venue listings.",
    };
  }
  if (currentVenueCount >= entitlements.venueLimit) {
    return {
      allowed: false,
      reason: `Venue listing limit reached (${currentVenueCount}/${entitlements.venueLimit}). Upgrade your subscription plan to publish more venues.`,
    };
  }
  return { allowed: true };
}

export function formatINR(amount: number | string | null | undefined): string {
  if (amount == null || amount === "") return "Price on enquiry";
  const num = typeof amount === "string" ? Number(amount) : amount;
  if (Number.isNaN(num)) return "Price on enquiry";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(num);
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

export const createEnquirySchema = z
  .object({
    venue_id: z.string().uuid("Invalid venue"),
    customer_name: z.string().trim().min(2, "Enter your full name").max(120),
    customer_email: z.string().trim().email("Enter a valid email address"),
    customer_phone: z
      .string()
      .trim()
      .min(8, "Enter a valid contact phone number")
      .max(24),
    event_type: z.string().trim().min(2, "Select an event type"),
    event_date: z.string().optional(),
    date_flexible: z.boolean().default(false),
    guest_count: z.coerce.number().int().min(10, "Minimum 10 guests").max(10000, "Maximum 10,000 guests"),
    budget_min: z.coerce.number().nonnegative().optional(),
    budget_max: z.coerce.number().nonnegative().optional(),
    message: z.string().trim().max(1500).default(""),
  })
  .refine(
    (v) =>
      v.budget_min == null ||
      v.budget_max == null ||
      v.budget_min === 0 ||
      v.budget_max === 0 ||
      v.budget_min <= v.budget_max,
    { message: "Minimum budget cannot exceed maximum budget", path: ["budget_max"] },
  )
  .refine((v) => v.date_flexible || (v.event_date != null && v.event_date.length > 0), {
    message: "Select an event date or mark date as flexible",
    path: ["event_date"],
  });

export const createBranchSchema = z.object({
  business_id: z.string().uuid(),
  name: z.string().trim().min(2, "Branch name is required").max(120),
  locality: z.string().trim().min(2, "Locality is required").max(80),
  address_line_1: z.string().trim().min(4, "Address is required").max(200),
  city: z.string().trim().min(2).max(60).default("Pune"),
  state: z.string().trim().min(2).max(60).default("Maharashtra"),
  postal_code: z.string().trim().min(4, "Valid postal code required").max(12),
  phone: z.string().trim().min(8, "Contact phone is required").max(24),
});

export const createVenueSchema = z
  .object({
    business_id: z.string().uuid(),
    branch_id: z.string().uuid("Select a branch"),
    name: z.string().trim().min(3, "Venue name is required").max(140),
    description: z.string().trim().min(15, "Provide a concise venue description").max(2000),
    venue_type: z.string().trim().min(2),
    event_types: z.array(z.string()).min(1, "Select at least one event type"),
    min_capacity: z.coerce.number().int().min(10).max(10000),
    max_capacity: z.coerce.number().int().min(10).max(20000),
    indicative_price_min: z.coerce.number().nonnegative(),
    indicative_price_max: z.coerce.number().nonnegative(),
    cover_image_key: z.string().default("baner-grand"),
    amenity_ids: z.array(z.string().uuid()).default([]),
  })
  .refine((v) => v.min_capacity <= v.max_capacity, {
    message: "Min capacity cannot exceed max capacity",
    path: ["max_capacity"],
  })
  .refine((v) => v.indicative_price_min <= v.indicative_price_max, {
    message: "Min price cannot exceed max price",
    path: ["indicative_price_max"],
  });