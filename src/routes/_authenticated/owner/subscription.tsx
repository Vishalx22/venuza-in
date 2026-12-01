import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Check } from "lucide-react";
import { ownerWorkspaceQuery } from "@/features/owner/owner-query";
import { switchOwnerPlanSandbox } from "@/lib/owner.functions";
import { formatINR } from "@/lib/domain";
import { StatusBadge } from "@/components/layout/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

export const Route = createFileRoute("/_authenticated/owner/subscription")({
  head: () => ({
    meta: [
      { title: "Subscription & Entitlements — Venuza Owner Portal" },
      { name: "description", content: "View plan entitlements, branch quotas, and billing history." },
      { property: "og:title", content: "Subscription — Venuza" },
      { property: "og:description", content: "Manage your Venuza venue owner subscription." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: OwnerSubscriptionPage,
});

function OwnerSubscriptionPage() {
  const { data } = useSuspenseQuery(ownerWorkspaceQuery);
  const queryClient = useQueryClient();
  const switchFn = useServerFn(switchOwnerPlanSandbox);
  const [busyPlanId, setBusyPlanId] = useState<string | null>(null);

  if (!data.business) return null;
  const bizId = data.business.id;

  async function handleSwitchPlan(planId: string) {
    setBusyPlanId(planId);
    try {
      await switchFn({ data: { business_id: bizId, plan_id: planId } });
      await queryClient.invalidateQueries({ queryKey: ["owner", "workspace"] });
      toast.success("Subscription updated via pilot sandbox checkout.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not change plan");
    } finally {
      setBusyPlanId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold">Subscription & Entitlements</h1>
          <p className="text-sm text-muted-foreground">
            Plan limits are enforced server-side. Pilot mode records sandbox transactions—live Razorpay gateway integration can be connected before commercial launch.
          </p>
        </div>
        {data.subscription && <StatusBadge status={data.subscription.status} />}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Current Active Plan</CardDescription>
            <CardTitle className="font-display text-2xl">
              {data.subscription?.plan_name ?? "Starter"} — {formatINR(data.subscription?.price_amount ?? 999)}/{data.subscription?.billing_interval === "annual" ? "yr" : "mo"}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Current period ends:{" "}
            {data.subscription
              ? new Date(data.subscription.current_period_end).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
              : "—"}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Live Quota Utilization</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span>Branches</span>
                <span className="font-semibold">{data.branches.length} / {data.entitlements.branchLimit}</span>
              </div>
              <Progress value={Math.min(100, (data.branches.length / Math.max(1, data.entitlements.branchLimit)) * 100)} />
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span>Venue Listings</span>
                <span className="font-semibold">{data.venues.length} / {data.entitlements.venueLimit}</span>
              </div>
              <Progress value={Math.min(100, (data.venues.length / Math.max(1, data.entitlements.venueLimit)) * 100)} />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {data.plans.map((plan) => {
          const isCurrent = data.subscription?.plan_id === plan.id && data.subscription?.status === "active";
          return (
            <Card key={plan.id} className={isCurrent ? "border-primary ring-1 ring-primary" : ""}>
              <CardHeader>
                <CardTitle className="font-display text-xl">{plan.name}</CardTitle>
                <CardDescription>{plan.description}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-2xl font-semibold">
                  {formatINR(plan.price_amount)}
                  <span className="text-xs font-normal text-muted-foreground">/{plan.billing_interval === "annual" ? "yr" : "mo"}</span>
                </p>
                <ul className="space-y-1.5 text-xs text-muted-foreground">
                  <li className="flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-primary" />{plan.branch_limit} branches</li>
                  <li className="flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-primary" />{plan.venue_limit} venue listings</li>
                  <li className="flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-primary" />{plan.staff_limit} team seats</li>
                </ul>
                <Button
                  className="w-full"
                  variant={isCurrent ? "secondary" : "default"}
                  disabled={isCurrent || busyPlanId === plan.id}
                  onClick={() => void handleSwitchPlan(plan.id)}
                >
                  {isCurrent ? "Current Plan" : busyPlanId === plan.id ? "Activating..." : "Activate (Pilot Sandbox)"}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="font-display text-xl">Payment History</CardTitle>
        </CardHeader>
        <CardContent>
          {data.payments.length === 0 ? (
            <p className="text-sm text-muted-foreground">No recorded transactions yet.</p>
          ) : (
            <div className="divide-y divide-border text-sm">
              {data.payments.map((tx) => (
                <div key={tx.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                  <div>
                    <p className="font-medium">{tx.provider_order_id}</p>
                    <p className="text-xs text-muted-foreground">
                      {tx.provider} • {new Date(tx.created_at).toLocaleDateString("en-IN")}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-semibold">{formatINR(tx.amount)}</span>
                    <StatusBadge status={tx.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}