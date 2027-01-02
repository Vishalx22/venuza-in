import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { AlertTriangle, ArrowRight, Building2, GitBranch, Inbox, MapPin } from "lucide-react";
import { ownerWorkspaceQuery } from "@/features/owner/owner-query";
import { StatusBadge } from "@/components/layout/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const Route = createFileRoute("/_authenticated/owner/")({
  head: () => ({
    meta: [
      { title: "Owner Dashboard — Venuza" },
      { name: "description", content: "Manage your venue business, branches, listings, and customer enquiries." },
      { property: "og:title", content: "Owner Dashboard — Venuza" },
      { property: "og:description", content: "Venue Owner Portal on Venuza." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: OwnerOverviewPage,
});

function OwnerOverviewPage() {
  const { data } = useSuspenseQuery(ownerWorkspaceQuery);
  if (!data.business) return null;

  const publishedCount = data.venues.filter((v) => v.publication_status === "published").length;
  const openEnquiries = data.enquiries.filter((e) => e.status !== "closed").length;
  const confirmedCount = data.enquiries.filter((e) => e.status === "booking_confirmed").length;

  return (
    <div className="space-y-7">
      <div data-slot="workspace-heading" className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <div>
          <p className="eyebrow mb-2">Your business at a glance</p>
          <h1 className="font-display text-3xl font-semibold">{data.business.display_name}</h1>
          <p className="text-sm text-muted-foreground">
            Tenant overview • {data.business.locality}, {data.business.city}
          </p>
        </div>
        <StatusBadge status={data.business.verification_status} />
      </div>

      {data.business.verification_status !== "approved" && (
        <div className="flex items-start gap-3 rounded-lg border border-warning/40 bg-warning/10 p-4 text-sm">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning-foreground" />
          <div>
            <p className="font-semibold text-foreground">
              Business Verification: {data.business.verification_status.replace(/_/g, " ")}
            </p>
            <p className="mt-0.5 text-muted-foreground">
              {data.business.verification_notes ||
                "Your business submission is awaiting Superadmin review. You can prepare branches and draft venues now; public listing visibility requires business approval."}
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription>Active Branches</CardDescription>
            <GitBranch className="h-9 w-9 rounded-xl bg-accent p-2 text-primary" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold tracking-tight">
              {data.branches.length} / {data.entitlements.branchLimit}
            </p>
            <p className="text-xs text-muted-foreground">Plan: {data.subscription?.plan_name ?? "Starter"}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription>Published Venues</CardDescription>
            <MapPin className="h-9 w-9 rounded-xl bg-accent p-2 text-primary" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold tracking-tight">
              {publishedCount} / {data.venues.length}
            </p>
            <p className="text-xs text-muted-foreground">Quota: up to {data.entitlements.venueLimit} listings</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription>Active Enquiries</CardDescription>
            <Inbox className="h-9 w-9 rounded-xl bg-accent p-2 text-primary" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold tracking-tight">{openEnquiries}</p>
            <p className="text-xs text-muted-foreground">{data.enquiries.length} total received</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription>Owner-Confirmed</CardDescription>
            <Building2 className="h-9 w-9 rounded-xl bg-accent p-2 text-primary" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold tracking-tight">{confirmedCount}</p>
            <p className="text-xs text-muted-foreground">Reported direct bookings</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="font-display text-xl">Recent Enquiries</CardTitle>
            <CardDescription>Respond promptly to turn event leads into site visits.</CardDescription>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link to="/owner/enquiries">
              Open Inbox <ArrowRight className="ml-1.5 h-4 w-4" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent>
          {data.enquiries.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">No enquiries received yet.</p>
          ) : (
            <div className="divide-y divide-border">
              {data.enquiries.slice(0, 5).map((enq) => (
                <div key={enq.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                  <div>
                    <p className="font-medium text-foreground">
                      {enq.customer_name} • {enq.event_type} ({enq.guest_count} guests)
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {enq.venues?.name} • {enq.date_flexible ? "Flexible date" : enq.event_date ?? "Date TBD"}
                    </p>
                  </div>
                  <StatusBadge status={enq.status} />
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}