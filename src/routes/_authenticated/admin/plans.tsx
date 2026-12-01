import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { adminDashboardQuery } from "@/features/admin/admin-query";
import { updateSubscriptionPlan } from "@/lib/admin.functions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/_authenticated/admin/plans")({
  head: () => ({
    meta: [
      { title: "Subscription Plans — Venuza Superadmin" },
      { name: "description", content: "Configure Venuza subscription pricing, branch quotas, and entitlements." },
      { property: "og:title", content: "Subscription Plans — Venuza Admin" },
      { property: "og:description", content: "Configure plan pricing and limits." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AdminPlansPage,
});

function AdminPlansPage() {
  const { data, isLoading } = useQuery(adminDashboardQuery);
  const queryClient = useQueryClient();
  const updateFn = useServerFn(updateSubscriptionPlan);
  const [busyId, setBusyId] = useState<string | null>(null);

  if (isLoading || !data) return <p className="text-sm text-muted-foreground">Loading plans...</p>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold">Subscription Plans & Entitlements</h1>
        <p className="text-sm text-muted-foreground">
          All branch and venue limits are driven dynamically from these plan definitions—no hardcoded plan checks.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {data.plans.map((plan) => (
          <PlanEditorCard
            key={plan.id}
            plan={plan}
            busy={busyId === plan.id}
            onSave={async (values) => {
              setBusyId(plan.id);
              try {
                await updateFn({ data: { plan_id: plan.id, ...values } });
                await queryClient.invalidateQueries({ queryKey: ["admin", "dashboard"] });
                toast.success(`${values.name} plan updated.`);
              } catch (err) {
                toast.error(err instanceof Error ? err.message : "Update failed");
              } finally {
                setBusyId(null);
              }
            }}
          />
        ))}
      </div>
    </div>
  );
}

interface PlanRow {
  id: string;
  code: string;
  name: string;
  billing_interval: string;
  price_amount: number | string;
  branch_limit: number;
  venue_limit: number;
  staff_limit: number;
  analytics_access: boolean;
  featured_listing_access: boolean;
  active: boolean;
}

function PlanEditorCard({
  plan,
  busy,
  onSave,
}: {
  plan: PlanRow;
  busy: boolean;
  onSave: (v: {
    name: string;
    price_amount: number;
    branch_limit: number;
    venue_limit: number;
    staff_limit: number;
    analytics_access: boolean;
    featured_listing_access: boolean;
    active: boolean;
  }) => Promise<void>;
}) {
  const [name, setName] = useState(plan.name);
  const [price, setPrice] = useState(String(plan.price_amount));
  const [branches, setBranches] = useState(String(plan.branch_limit));
  const [venues, setVenues] = useState(String(plan.venue_limit));
  const [staff, setStaff] = useState(String(plan.staff_limit));
  const [analytics, setAnalytics] = useState(plan.analytics_access);
  const [featured, setFeatured] = useState(plan.featured_listing_access);
  const [active, setActive] = useState(plan.active);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-display text-xl">{plan.name} ({plan.code})</CardTitle>
        <CardDescription>Billing interval: {plan.billing_interval} • Currency: INR</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3.5">
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <Label>Plan Name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label>Price (INR)</Label>
            <Input type="number" min={0} value={price} onChange={(e) => setPrice(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label>Branch Limit</Label>
            <Input type="number" min={1} value={branches} onChange={(e) => setBranches(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label>Venue Limit</Label>
            <Input type="number" min={1} value={venues} onChange={(e) => setVenues(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label>Staff Limit</Label>
            <Input type="number" min={1} value={staff} onChange={(e) => setStaff(e.target.value)} />
          </div>
        </div>
        <div className="flex flex-wrap gap-4 pt-1 text-xs">
          <label className="flex items-center gap-1.5">
            <Checkbox checked={analytics} onCheckedChange={(v) => setAnalytics(Boolean(v))} /> Analytics
          </label>
          <label className="flex items-center gap-1.5">
            <Checkbox checked={featured} onCheckedChange={(v) => setFeatured(Boolean(v))} /> Featured Access
          </label>
          <label className="flex items-center gap-1.5">
            <Checkbox checked={active} onCheckedChange={(v) => setActive(Boolean(v))} /> Active
          </label>
        </div>
        <Button
          size="sm"
          disabled={busy}
          onClick={() =>
            void onSave({
              name,
              price_amount: Number(price),
              branch_limit: Number(branches),
              venue_limit: Number(venues),
              staff_limit: Number(staff),
              analytics_access: analytics,
              featured_listing_access: featured,
              active,
            })
          }
        >
          {busy ? "Saving..." : "Save Plan"}
        </Button>
      </CardContent>
    </Card>
  );
}