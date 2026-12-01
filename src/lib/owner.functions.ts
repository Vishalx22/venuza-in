import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  canCreateBranch,
  canCreateVenue,
  canTransitionEnquiryStatus,
  createBranchSchema,
  createVenueSchema,
  ENQUIRY_STATUSES,
  slugify,
  type EnquiryStatus,
} from "./domain";

export const createOwnerBusiness = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) =>
    z
      .object({
        legal_name: z.string().trim().min(3, "Legal business name required").max(160),
        display_name: z.string().trim().min(2, "Display name required").max(140),
        city: z.string().trim().min(2).default("Pune"),
        locality: z.string().trim().min(2, "Locality required").max(80),
        contact_email: z.string().trim().email("Valid business email required"),
        contact_phone: z.string().trim().min(8, "Valid phone required").max(24),
        gst_or_reg_number: z.string().trim().max(40).default(""),
        description: z.string().trim().max(1200).default(""),
      })
      .parse(data),
  )
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { writeAuditLog } = await import("./venuza.server");
    const slug = `${slugify(data.display_name)}-${Math.random().toString(36).slice(2, 6)}`;

    const { data: biz, error: bizErr } = await supabaseAdmin
      .from("businesses")
      .insert({
        ...data,
        slug,
        verification_status: "pending",
        status: "active",
      })
      .select()
      .single();
    if (bizErr || !biz) throw new Error(bizErr?.message ?? "Could not create business");

    await supabaseAdmin.from("business_members").insert({
      business_id: biz.id,
      user_id: context.userId,
      member_role: "owner",
      status: "active",
    });

    await supabaseAdmin
      .from("user_roles")
      .upsert({ user_id: context.userId, role: "owner" }, { onConflict: "user_id,role" });

    const { data: starterPlan } = await supabaseAdmin
      .from("subscription_plans")
      .select("id")
      .eq("code", "starter")
      .maybeSingle();

    if (starterPlan) {
      await supabaseAdmin.from("subscriptions").insert({
        business_id: biz.id,
        plan_id: starterPlan.id,
        status: "trial",
      });
    }

    await writeAuditLog({
      actorUserId: context.userId,
      actorEmail: data.contact_email,
      businessId: biz.id,
      action: "business.onboarded",
      targetType: "business",
      targetId: biz.id,
      details: { display_name: biz.display_name, locality: biz.locality },
    });

    return biz;
  });

export const getOwnerWorkspace = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { businessId?: string } | undefined) => data ?? {})
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { resolveBusinessEntitlements } = await import("./venuza.server");

    const { data: memberships } = await supabase
      .from("business_members")
      .select("business_id, member_role, businesses(*)")
      .eq("user_id", userId)
      .eq("status", "active");

    const list = (memberships ?? []).filter((m) => m.businesses != null);
    const activeMembership =
      (data.businessId ? list.find((m) => m.business_id === data.businessId) : list[0]) ?? null;

    if (!activeMembership || !activeMembership.businesses) {
      return { business: null, memberships: [] };
    }

    const businessId = activeMembership.business_id;
    const [
      { data: branches },
      { data: venues },
      { data: enquiries },
      { data: blocks },
      { data: payments },
      { data: amenities },
      { data: plans },
      entitlementState,
    ] = await Promise.all([
      supabase.from("branches").select("*").eq("business_id", businessId).order("created_at", { ascending: false }),
      supabase
        .from("venues")
        .select("*, branches(name, locality), venue_packages(*), venue_amenities(amenity_id, amenities(id, name, code))")
        .eq("business_id", businessId)
        .order("created_at", { ascending: false }),
      supabase
        .from("enquiries")
        .select("*, venues(name, slug), branches(name, locality), enquiry_status_history(id, from_status, to_status, note, changed_at, changed_by)")
        .eq("business_id", businessId)
        .order("created_at", { ascending: false })
        .limit(100),
      supabase
        .from("availability_blocks")
        .select("*, venues(name)")
        .eq("business_id", businessId)
        .order("start_date", { ascending: true }),
      supabase
        .from("payment_transactions")
        .select("*")
        .eq("business_id", businessId)
        .order("created_at", { ascending: false })
        .limit(20),
      supabase.from("amenities").select("id, code, name, category").eq("active", true).order("name"),
      supabase.from("subscription_plans").select("*").eq("active", true).order("sort_order"),
      resolveBusinessEntitlements(businessId),
    ]);

    return {
      business: activeMembership.businesses,
      memberRole: activeMembership.member_role,
      memberships: list.map((m) => ({
        business_id: m.business_id,
        member_role: m.member_role,
        display_name: m.businesses?.display_name ?? "",
      })),
      branches: branches ?? [],
      venues: venues ?? [],
      enquiries: enquiries ?? [],
      availabilityBlocks: blocks ?? [],
      payments: payments ?? [],
      amenities: amenities ?? [],
      plans: plans ?? [],
      entitlements: entitlementState.entitlements,
      subscription: entitlementState.subscription,
    };
  });

export const updateOwnerBusiness = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) =>
    z
      .object({
        business_id: z.string().uuid(),
        legal_name: z.string().trim().min(3).max(160),
        display_name: z.string().trim().min(2).max(140),
        city: z.string().trim().min(2),
        locality: z.string().trim().min(2),
        contact_email: z.string().trim().email(),
        contact_phone: z.string().trim().min(8),
        gst_or_reg_number: z.string().trim().max(40),
        description: z.string().trim().max(1200),
        resubmit_verification: z.boolean().optional(),
      })
      .parse(data),
  )
  .handler(async ({ data, context }) => {
    const { assertBusinessMember } = await import("./venuza.server");
    await assertBusinessMember(context.supabase, context.userId, data.business_id);

    const { business_id, resubmit_verification, ...fields } = data;
    const updatePayload = resubmit_verification
      ? { ...fields, verification_status: "pending" as const }
      : fields;

    const { data: updated, error } = await context.supabase
      .from("businesses")
      .update(updatePayload)
      .eq("id", business_id)
      .select()
      .single();

    if (error) throw new Error(error.message);
    return updated;
  });

export const createOwnerBranch = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: z.input<typeof createBranchSchema>) => createBranchSchema.parse(data))
  .handler(async ({ data, context }) => {
    const { assertBusinessMember, resolveBusinessEntitlements } = await import("./venuza.server");
    await assertBusinessMember(context.supabase, context.userId, data.business_id);

    const { count } = await context.supabase
      .from("branches")
      .select("id", { count: "exact", head: true })
      .eq("business_id", data.business_id)
      .eq("status", "active");

    const { entitlements } = await resolveBusinessEntitlements(data.business_id);
    const check = canCreateBranch(count ?? 0, entitlements);
    if (!check.allowed) {
      throw new Error(check.reason ?? "Branch entitlement limit exceeded.");
    }

    const { data: created, error } = await context.supabase
      .from("branches")
      .insert({ ...data, status: "active" })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return created;
  });

export const deleteOwnerBranch = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { business_id: string; branch_id: string }) =>
    z.object({ business_id: z.string().uuid(), branch_id: z.string().uuid() }).parse(data),
  )
  .handler(async ({ data, context }) => {
    const { assertBusinessMember } = await import("./venuza.server");
    await assertBusinessMember(context.supabase, context.userId, data.business_id);
    const { error } = await context.supabase
      .from("branches")
      .delete()
      .eq("id", data.branch_id)
      .eq("business_id", data.business_id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const createOwnerVenue = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: z.input<typeof createVenueSchema>) => createVenueSchema.parse(data))
  .handler(async ({ data, context }) => {
    const { assertBusinessMember, resolveBusinessEntitlements } = await import("./venuza.server");
    await assertBusinessMember(context.supabase, context.userId, data.business_id);

    const { count } = await context.supabase
      .from("venues")
      .select("id", { count: "exact", head: true })
      .eq("business_id", data.business_id);

    const { entitlements } = await resolveBusinessEntitlements(data.business_id);
    const check = canCreateVenue(count ?? 0, entitlements);
    if (!check.allowed) {
      throw new Error(check.reason ?? "Venue entitlement limit exceeded.");
    }

    const { amenity_ids, ...venueFields } = data;
    const slug = `${slugify(data.name)}-${Math.random().toString(36).slice(2, 6)}`;

    const { data: created, error } = await context.supabase
      .from("venues")
      .insert({ ...venueFields, slug, currency_code: "INR", publication_status: "draft" })
      .select()
      .single();
    if (error || !created) throw new Error(error?.message ?? "Failed to create venue");

    if (amenity_ids.length > 0) {
      await context.supabase
        .from("venue_amenities")
        .insert(amenity_ids.map((amenity_id) => ({ venue_id: created.id, amenity_id })));
    }
    return created;
  });

export const submitVenueForReview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { business_id: string; venue_id: string }) =>
    z.object({ business_id: z.string().uuid(), venue_id: z.string().uuid() }).parse(data),
  )
  .handler(async ({ data, context }) => {
    const { assertBusinessMember } = await import("./venuza.server");
    await assertBusinessMember(context.supabase, context.userId, data.business_id);

    const { data: updated, error } = await context.supabase
      .from("venues")
      .update({ publication_status: "pending_review" })
      .eq("id", data.venue_id)
      .eq("business_id", data.business_id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return updated;
  });

export const addVenuePackage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) =>
    z
      .object({
        business_id: z.string().uuid(),
        venue_id: z.string().uuid(),
        name: z.string().trim().min(2).max(120),
        description: z.string().trim().max(600).default(""),
        price_amount: z.coerce.number().positive("Price must be positive"),
        guest_limit: z.coerce.number().int().positive("Guest limit must be positive"),
      })
      .parse(data),
  )
  .handler(async ({ data, context }) => {
    const { assertBusinessMember } = await import("./venuza.server");
    await assertBusinessMember(context.supabase, context.userId, data.business_id);
    const { data: created, error } = await context.supabase
      .from("venue_packages")
      .insert({ ...data, currency_code: "INR", active: true })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return created;
  });

export const updateEnquiryStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) =>
    z
      .object({
        business_id: z.string().uuid(),
        enquiry_id: z.string().uuid(),
        to_status: z.enum(ENQUIRY_STATUSES),
        note: z.string().trim().max(1000).default(""),
      })
      .parse(data),
  )
  .handler(async ({ data, context }) => {
    const { assertBusinessMember } = await import("./venuza.server");
    await assertBusinessMember(context.supabase, context.userId, data.business_id);

    const { data: current, error: fetchErr } = await context.supabase
      .from("enquiries")
      .select("id, status, business_id")
      .eq("id", data.enquiry_id)
      .eq("business_id", data.business_id)
      .maybeSingle();

    if (fetchErr || !current) throw new Error("Enquiry not found for your business.");

    const fromStatus = current.status as EnquiryStatus;
    if (!canTransitionEnquiryStatus(fromStatus, data.to_status)) {
      throw new Error(`Invalid status transition from "${fromStatus}" to "${data.to_status}".`);
    }

    const { error: updErr } = await context.supabase
      .from("enquiries")
      .update({ status: data.to_status })
      .eq("id", current.id)
      .eq("business_id", data.business_id);
    if (updErr) throw new Error(updErr.message);

    const { error: histErr } = await context.supabase.from("enquiry_status_history").insert({
      business_id: data.business_id,
      enquiry_id: current.id,
      from_status: fromStatus,
      to_status: data.to_status,
      changed_by: context.userId,
      note: data.note,
    });
    if (histErr) throw new Error(histErr.message);

    return { ok: true, status: data.to_status };
  });

export const createAvailabilityBlock = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) =>
    z
      .object({
        business_id: z.string().uuid(),
        venue_id: z.string().uuid(),
        start_date: z.string().min(8),
        end_date: z.string().min(8),
        block_type: z.enum(["owner_hold", "maintenance", "tentative_event"]),
        note: z.string().trim().max(400).default(""),
      })
      .refine((v) => v.end_date >= v.start_date, {
        message: "End date must be on or after start date",
        path: ["end_date"],
      })
      .parse(data),
  )
  .handler(async ({ data, context }) => {
    const { assertBusinessMember } = await import("./venuza.server");
    await assertBusinessMember(context.supabase, context.userId, data.business_id);
    const { data: created, error } = await context.supabase
      .from("availability_blocks")
      .insert(data)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return created;
  });

export const deleteAvailabilityBlock = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { business_id: string; block_id: string }) =>
    z.object({ business_id: z.string().uuid(), block_id: z.string().uuid() }).parse(data),
  )
  .handler(async ({ data, context }) => {
    const { assertBusinessMember } = await import("./venuza.server");
    await assertBusinessMember(context.supabase, context.userId, data.business_id);
    const { error } = await context.supabase
      .from("availability_blocks")
      .delete()
      .eq("id", data.block_id)
      .eq("business_id", data.business_id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const switchOwnerPlanSandbox = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { business_id: string; plan_id: string }) =>
    z.object({ business_id: z.string().uuid(), plan_id: z.string().uuid() }).parse(data),
  )
  .handler(async ({ data, context }) => {
    const { assertBusinessMember, writeAuditLog } = await import("./venuza.server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await assertBusinessMember(context.supabase, context.userId, data.business_id);

    const { data: plan, error: pErr } = await supabaseAdmin
      .from("subscription_plans")
      .select("*")
      .eq("id", data.plan_id)
      .eq("active", true)
      .maybeSingle();
    if (pErr || !plan) throw new Error("Selected plan is unavailable.");

    const periodDays = plan.billing_interval === "annual" ? 365 : 30;
    const { data: sub, error: sErr } = await supabaseAdmin
      .from("subscriptions")
      .insert({
        business_id: data.business_id,
        plan_id: plan.id,
        status: "active",
        current_period_start: new Date().toISOString(),
        current_period_end: new Date(Date.now() + periodDays * 86400 * 1000).toISOString(),
        notes: "Activated via pilot sandbox checkout.",
      })
      .select()
      .single();
    if (sErr || !sub) throw new Error(sErr?.message ?? "Failed to update subscription.");

    const txSuffix = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    await supabaseAdmin.from("payment_transactions").insert({
      business_id: data.business_id,
      subscription_id: sub.id,
      provider: "razorpay_sandbox",
      provider_order_id: `order_sbx_${txSuffix}`,
      provider_payment_id: `pay_sbx_${txSuffix}`,
      amount: plan.price_amount,
      currency_code: plan.currency_code,
      status: "verified_sandbox",
      verified_at: new Date().toISOString(),
    });

    const { data: profile } = await context.supabase
      .from("profiles")
      .select("email")
      .eq("id", context.userId)
      .maybeSingle();

    await writeAuditLog({
      actorUserId: context.userId,
      actorEmail: profile?.email ?? "",
      businessId: data.business_id,
      action: "subscription.plan_switched_sandbox",
      targetType: "subscription",
      targetId: sub.id,
      details: { plan_code: plan.code, amount_inr: Number(plan.price_amount) },
    });

    return { subscription: sub, plan };
  });