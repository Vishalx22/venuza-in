import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { adminDashboardQuery } from "@/features/admin/admin-query";
import { updateTenantSubscription } from "@/lib/admin.functions";
import { formatINR } from "@/lib/domain";
import { StatusBadge } from "@/components/layout/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/_authenticated/admin/subscriptions")({
  head: () => ({
    meta: [
      { title: "Tenant Subscriptions — Venuza Superadmin" },
      { name: "description", content: "Monitor tenant billing states and apply audited entitlement overrides." },
      { property: "og:title", content: "Tenant Subscriptions — Venuza Admin" },
      { property: "og:description", content: "Manage tenant subscriptions and overrides." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AdminSubscriptionsPage,
});

const SUB_STATUSES = ["trial", "active", "past_due", "grace_period", "expired", "cancelled", "suspended"] as const;

function AdminSubscriptionsPage() {
  const { data, isLoading } = useQuery(adminDashboardQuery);
  const queryClient = useQueryClient();
  const updateFn = useServerFn(updateTenantSubscription);
  const [busyId, setBusyId] = useState<string | null>(null);

  if (isLoading || !data) return <p className="text-sm text-muted-foreground">Loading tenant subscriptions...</p>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold">Tenant Subscriptions & Overrides</h1>
        <p className="text-sm text-muted-foreground">
          Inspect subscription status and apply documented, audited branch or venue overrides when policy allows.
        </p>
      </div>

      <div className="space-y-4">
        {data.subscriptions.map((sub) => (
          <SubscriptionRowCard
            key={sub.id}
            sub={sub}
            busy={busyId === sub.id}
            onSave={async (payload) => {
              setBusyId(sub.id);
              try {
                await updateFn({ data: { subscription_id: sub.id, ...payload } });
                await queryClient.invalidateQueries({ queryKey: ["admin", "dashboard"] });
                toast.success("Tenant subscription updated and logged.");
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

function SubscriptionRowCard({
  sub,
  busy,
  onSave,
}: {
  sub: {
    id: string;
    status: string;
    override_branch_limit: number | null;
    override_venue_limit: number | null;
    notes: string;
    businesses: { display_name: string; city: string } | null;
    subscription_plans: { name: string; price_amount: number | string; branch_limit: number; venue_limit: number } | null;
  };
  busy: boolean;
  onSave: (v: {
    status: (typeof SUB_STATUSES)[number];
    override_branch_limit: number | null;
    override_venue_limit: number | null;
    notes: string;
  }) => Promise<void>;
}) {
  const [status, setStatus] = useState<(typeof SUB_STATUSES)[number]>(sub.status as (typeof SUB_STATUSES)[number]);
  const [branchOverride, setBranchOverride] = useState(sub.override_branch_limit ? String(sub.override_branch_limit) : "");
  const [venueOverride, setVenueOverride] = useState(sub.override_venue_limit ? String(sub.override_venue_limit) : "");
  const [notes, setNotes] = useState(sub.notes);

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2 pb-3">
        <div>
          <CardTitle className="font-display text-lg">{sub.businesses?.display_name ?? "Tenant"}</CardTitle>
          <CardDescription>
            Plan: {sub.subscription_plans?.name} ({formatINR(sub.subscription_plans?.price_amount)}) • Base limits: {sub.subscription_plans?.branch_limit} branches / {sub.subscription_plans?.venue_limit} venues
          </CardDescription>
        </div>
        <StatusBadge status={sub.status} />
      </CardHeader>
      <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="space-y-1">
          <Label className="text-xs">Status</Label>
          <Select value={status} onValueChange={(v) => setStatus(v as (typeof SUB_STATUSES)[number])}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {SUB_STATUSES.map((st) => (
                <SelectItem key={st} value={st}>{st.replace(/_/g, " ")}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Branch Override</Label>
          <Input type="number" min={1} placeholder="Plan default" value={branchOverride} onChange={(e) => setBranchOverride(e.target.value)} />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Venue Override</Label>
          <Input type="number" min={1} placeholder="Plan default" value={venueOverride} onChange={(e) => setVenueOverride(e.target.value)} />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Audit Reason</Label>
          <Input placeholder="Override reason" value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>
        <div className="flex items-end">
          <Button
            className="w-full"
            size="sm"
            disabled={busy}
            onClick={() =>
              void onSave({
                status,
                override_branch_limit: branchOverride ? Number(branchOverride) : null,
                override_venue_limit: venueOverride ? Number(venueOverride) : null,
                notes,
              })
            }
          >
            {busy ? "Saving..." : "Apply"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}