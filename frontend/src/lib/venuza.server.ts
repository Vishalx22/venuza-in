import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { evaluateEntitlements, type EffectiveEntitlements } from "./domain";

export function createServerPublicClient(): SupabaseClient<Database> {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) {
    throw new Error("Missing SUPABASE_URL or SUPABASE_PUBLISHABLE_KEY");
  }
  return createClient<Database>(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(
          typeof Request !== "undefined" && input instanceof Request ? input.headers : undefined,
        );
        if (init?.headers) {
          new Headers(init.headers).forEach((v, k) => h.set(k, v));
        }
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) {
          h.delete("Authorization");
        }
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

export async function assertSuperadmin(
  supabase: SupabaseClient<Database>,
  userId: string,
): Promise<{ email: string }> {
  const { data: isSuper, error } = await supabase.rpc("has_role", {
    _user_id: userId,
    _role: "superadmin",
  });
  if (error || !isSuper) {
    throw new Error("Forbidden: Superadmin access required");
  }
  const { data: profile } = await supabase
    .from("profiles")
    .select("email")
    .eq("id", userId)
    .maybeSingle();
  return { email: profile?.email ?? "" };
}

export async function assertBusinessMember(
  supabase: SupabaseClient<Database>,
  userId: string,
  businessId: string,
): Promise<{ memberRole: string }> {
  const { data: member } = await supabase
    .from("business_members")
    .select("member_role, status")
    .eq("business_id", businessId)
    .eq("user_id", userId)
    .eq("status", "active")
    .maybeSingle();

  if (member) return { memberRole: member.member_role };

  const { data: isSuper } = await supabase.rpc("has_role", {
    _user_id: userId,
    _role: "superadmin",
  });
  if (isSuper) return { memberRole: "superadmin" };

  throw new Error("Forbidden: You do not have access to this business tenant");
}

export async function resolveBusinessEntitlements(businessId: string): Promise<{
  entitlements: EffectiveEntitlements;
  subscription: {
    id: string;
    status: string;
    plan_id: string;
    plan_name: string;
    plan_code: string;
    price_amount: number;
    billing_interval: string;
    current_period_end: string;
    override_branch_limit: number | null;
    override_venue_limit: number | null;
  } | null;
}> {
  const { data: sub } = await supabaseAdmin
    .from("subscriptions")
    .select(
      "id, status, plan_id, grace_until, current_period_end, override_branch_limit, override_venue_limit, subscription_plans(name, code, price_amount, billing_interval, branch_limit, venue_limit, staff_limit, analytics_access, featured_listing_access)",
    )
    .eq("business_id", businessId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!sub || !sub.subscription_plans) {
    return { entitlements: evaluateEntitlements(null), subscription: null };
  }

  const plan = sub.subscription_plans;
  const entitlements = evaluateEntitlements({
    subscriptionStatus: new Date(sub.grace_until ?? sub.current_period_end).getTime() < Date.now() ? "expired" : sub.status,
    planBranchLimit: plan.branch_limit,
    planVenueLimit: plan.venue_limit,
    planStaffLimit: plan.staff_limit,
    overrideBranchLimit: sub.override_branch_limit,
    overrideVenueLimit: sub.override_venue_limit,
    analyticsAccess: plan.analytics_access,
    featuredListingAccess: plan.featured_listing_access,
  });

  return {
    entitlements,
    subscription: {
      id: sub.id,
      status: sub.status,
      plan_id: sub.plan_id,
      plan_name: plan.name,
      plan_code: plan.code,
      price_amount: Number(plan.price_amount),
      billing_interval: plan.billing_interval,
      current_period_end: sub.current_period_end,
      override_branch_limit: sub.override_branch_limit,
      override_venue_limit: sub.override_venue_limit,
    },
  };
}

export async function writeAuditLog(params: {
  actorUserId: string;
  actorEmail: string;
  businessId?: string | null;
  action: string;
  targetType: string;
  targetId: string;
  outcome?: string;
  details?: Record<string, string | number | boolean | null>;
}): Promise<void> {
  await supabaseAdmin.from("audit_logs").insert({
    actor_user_id: params.actorUserId,
    actor_email: params.actorEmail,
    business_id: params.businessId ?? null,
    action: params.action,
    target_type: params.targetType,
    target_id: params.targetId,
    outcome: params.outcome ?? "success",
    details: params.details ?? {},
  });
}