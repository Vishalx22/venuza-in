import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const getAdminDashboardData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { assertSuperadmin } = await import("./venuza.server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await assertSuperadmin(context.supabase, context.userId);

    const [
      { data: businesses },
      { data: venues },
      { data: plans },
      { data: subscriptions },
      { data: auditLogs },
      { count: enquiriesCount },
      { count: branchesCount },
    ] = await Promise.all([
      supabaseAdmin.from("businesses").select("*").order("created_at", { ascending: false }).limit(100),
      supabaseAdmin
        .from("venues")
        .select("*, branches(name, locality, city), businesses(id, display_name, verification_status)")
        .order("created_at", { ascending: false })
        .limit(100),
      supabaseAdmin.from("subscription_plans").select("*").order("sort_order"),
      supabaseAdmin
        .from("subscriptions")
        .select("*, businesses(display_name, city, verification_status), subscription_plans(name, code, price_amount, billing_interval, branch_limit, venue_limit)")
        .order("created_at", { ascending: false })
        .limit(100),
      supabaseAdmin.from("audit_logs").select("*").order("created_at", { ascending: false }).limit(100),
      supabaseAdmin.from("enquiries").select("id", { count: "exact", head: true }),
      supabaseAdmin.from("branches").select("id", { count: "exact", head: true }),
    ]);

    const bizList = businesses ?? [];
    const venueList = venues ?? [];
    const subList = subscriptions ?? [];

    // Deduplicate latest subscription per business for MRR calculation
    const latestSubByBiz = new Map<string, (typeof subList)[number]>();
    for (const s of subList) {
      if (!latestSubByBiz.has(s.business_id)) {
        latestSubByBiz.set(s.business_id, s);
      }
    }
    let activeMrr = 0;
    let payingCount = 0;
    for (const s of latestSubByBiz.values()) {
      if (s.status === "active" && s.subscription_plans) {
        payingCount += 1;
        const amt = Number(s.subscription_plans.price_amount);
        activeMrr += s.subscription_plans.billing_interval === "annual" ? amt / 12 : amt;
      }
    }

    return {
      kpis: {
        totalBusinesses: bizList.length,
        verifiedBusinesses: bizList.filter((b) => b.verification_status === "approved").length,
        pendingVerifications: bizList.filter((b) => b.verification_status === "pending").length,
        totalBranches: branchesCount ?? 0,
        publishedVenues: venueList.filter((v) => v.publication_status === "published").length,
        pendingModeration: venueList.filter((v) => v.publication_status === "pending_review").length,
        totalEnquiries: enquiriesCount ?? 0,
        payingBusinesses: payingCount,
        activeMrr: Math.round(activeMrr),
      },
      businesses: bizList,
      venues: venueList,
      plans: plans ?? [],
      subscriptions: subList,
      auditLogs: auditLogs ?? [],
    };
  });

export const reviewBusinessVerification = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) =>
    z
      .object({
        business_id: z.string().uuid(),
        decision: z.enum(["approved", "rejected", "changes_requested"]),
        notes: z.string().trim().min(3, "Provide a brief verification reason/note").max(800),
      })
      .parse(data),
  )
  .handler(async ({ data, context }) => {
    const { assertSuperadmin, writeAuditLog } = await import("./venuza.server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { email } = await assertSuperadmin(context.supabase, context.userId);

    const { data: updated, error } = await supabaseAdmin
      .from("businesses")
      .update({
        verification_status: data.decision,
        verification_notes: data.notes,
        verified_by: context.userId,
        verified_at: new Date().toISOString(),
      })
      .eq("id", data.business_id)
      .select()
      .single();

    if (error || !updated) throw new Error(error?.message ?? "Failed to update verification");

    await writeAuditLog({
      actorUserId: context.userId,
      actorEmail: email,
      businessId: updated.id,
      action: `business.verification.${data.decision}`,
      targetType: "business",
      targetId: updated.id,
      details: { display_name: updated.display_name, notes: data.notes },
    });

    return updated;
  });

export const moderateVenueListing = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) =>
    z
      .object({
        venue_id: z.string().uuid(),
        publication_status: z.enum(["published", "rejected", "suspended", "draft"]),
        is_featured: z.boolean().optional(),
        notes: z.string().trim().max(800).default(""),
      })
      .parse(data),
  )
  .handler(async ({ data, context }) => {
    const { assertSuperadmin, writeAuditLog } = await import("./venuza.server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { email } = await assertSuperadmin(context.supabase, context.userId);

    const { data: venue } = await supabaseAdmin
      .from("venues")
      .select("id, business_id, name, businesses(verification_status)")
      .eq("id", data.venue_id)
      .maybeSingle();

    if (!venue) throw new Error("Venue not found.");
    if (data.publication_status === "published" && venue.businesses?.verification_status !== "approved") {
      throw new Error("Cannot publish listing until its parent business is verified and approved.");
    }

    const payload: {
      publication_status: "published" | "rejected" | "suspended" | "draft";
      moderation_notes: string;
      is_featured?: boolean;
    } = {
      publication_status: data.publication_status,
      moderation_notes: data.notes,
    };
    if (typeof data.is_featured === "boolean") {
      payload.is_featured = data.is_featured;
    }

    const { data: updated, error } = await supabaseAdmin
      .from("venues")
      .update(payload)
      .eq("id", data.venue_id)
      .select()
      .single();
    if (error || !updated) throw new Error(error?.message ?? "Failed to moderate venue");

    await writeAuditLog({
      actorUserId: context.userId,
      actorEmail: email,
      businessId: venue.business_id,
      action: `venue.moderation.${data.publication_status}`,
      targetType: "venue",
      targetId: venue.id,
      details: { venue_name: venue.name, notes: data.notes, is_featured: updated.is_featured },
    });

    return updated;
  });

export const updateSubscriptionPlan = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) =>
    z
      .object({
        plan_id: z.string().uuid(),
        name: z.string().trim().min(2).max(80),
        price_amount: z.coerce.number().nonnegative(),
        branch_limit: z.coerce.number().int().min(1).max(500),
        venue_limit: z.coerce.number().int().min(1).max(1000),
        staff_limit: z.coerce.number().int().min(1).max(500),
        analytics_access: z.boolean(),
        featured_listing_access: z.boolean(),
        active: z.boolean(),
      })
      .parse(data),
  )
  .handler(async ({ data, context }) => {
    const { assertSuperadmin, writeAuditLog } = await import("./venuza.server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { email } = await assertSuperadmin(context.supabase, context.userId);

    const { plan_id, ...fields } = data;
    const { data: updated, error } = await supabaseAdmin
      .from("subscription_plans")
      .update(fields)
      .eq("id", plan_id)
      .select()
      .single();
    if (error || !updated) throw new Error(error?.message ?? "Failed to update plan");

    await writeAuditLog({
      actorUserId: context.userId,
      actorEmail: email,
      action: "plan.updated",
      targetType: "subscription_plan",
      targetId: updated.id,
      details: {
        name: updated.name,
        price_amount: Number(updated.price_amount),
        branch_limit: updated.branch_limit,
        venue_limit: updated.venue_limit,
      },
    });

    return updated;
  });

export const updateTenantSubscription = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) =>
    z
      .object({
        subscription_id: z.string().uuid(),
        status: z.enum(["trial", "active", "past_due", "grace_period", "expired", "cancelled", "suspended"]),
        override_branch_limit: z.coerce.number().int().positive().nullable().optional(),
        override_venue_limit: z.coerce.number().int().positive().nullable().optional(),
        notes: z.string().trim().max(500).default(""),
      })
      .parse(data),
  )
  .handler(async ({ data, context }) => {
    const { assertSuperadmin, writeAuditLog } = await import("./venuza.server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { email } = await assertSuperadmin(context.supabase, context.userId);

    const { data: updated, error } = await supabaseAdmin
      .from("subscriptions")
      .update({
        status: data.status,
        override_branch_limit: data.override_branch_limit ?? null,
        override_venue_limit: data.override_venue_limit ?? null,
        notes: data.notes,
      })
      .eq("id", data.subscription_id)
      .select()
      .single();

    if (error || !updated) throw new Error(error?.message ?? "Failed to update subscription");

    await writeAuditLog({
      actorUserId: context.userId,
      actorEmail: email,
      businessId: updated.business_id,
      action: "subscription.override_updated",
      targetType: "subscription",
      targetId: updated.id,
      details: {
        status: updated.status,
        override_branch_limit: updated.override_branch_limit,
        override_venue_limit: updated.override_venue_limit,
        notes: data.notes,
      },
    });

    return updated;
  });