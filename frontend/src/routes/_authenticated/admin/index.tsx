import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Building2, ClipboardCheck, IndianRupee, Inbox } from "lucide-react";
import { adminDashboardQuery } from "@/features/admin/admin-query";
import { formatINR } from "@/lib/domain";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const Route = createFileRoute("/_authenticated/admin/")({
  head: () => ({
    meta: [
      { title: "Superadmin Dashboard — Venuza" },
      { name: "description", content: "Platform operations, business verification, venue moderation, and MRR analytics." },
      { property: "og:title", content: "Superadmin Dashboard — Venuza" },
      { property: "og:description", content: "Venuza Superadmin operations portal." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AdminOverviewPage,
});

function AdminOverviewPage() {
  const { data, isLoading, error } = useQuery(adminDashboardQuery);

  if (isLoading) return <p className="text-sm text-muted-foreground">Loading platform telemetry...</p>;
  if (error || !data) return <p className="text-sm text-destructive">{error instanceof Error ? error.message : "Failed to load admin metrics."}</p>;

  const { kpis } = data;

  return (
    <div className="space-y-7">
      <div data-slot="workspace-heading">
        <p className="eyebrow mb-2">Your platform at a glance</p>
        <h1 className="font-display text-3xl font-semibold">Platform Operations Overview</h1>
        <p className="text-sm text-muted-foreground">Pune & Pimpri-Chinchwad marketplace metrics and operational queues.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription>Verified Businesses</CardDescription>
            <Building2 className="h-9 w-9 rounded-xl bg-accent p-2 text-primary" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold tracking-tight">{kpis.verifiedBusinesses} / {kpis.totalBusinesses}</p>
            <p className="text-xs text-muted-foreground">{kpis.pendingVerifications} pending verification</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription>Published Venues</CardDescription>
            <ClipboardCheck className="h-9 w-9 rounded-xl bg-accent p-2 text-primary" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold tracking-tight">{kpis.publishedVenues}</p>
            <p className="text-xs text-muted-foreground">{kpis.pendingModeration} awaiting moderation</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription>Total Enquiries</CardDescription>
            <Inbox className="h-9 w-9 rounded-xl bg-accent p-2 text-primary" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold tracking-tight">{kpis.totalEnquiries}</p>
            <p className="text-xs text-muted-foreground">Across {kpis.totalBranches} active branches</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription>Active MRR</CardDescription>
            <IndianRupee className="h-9 w-9 rounded-xl bg-accent p-2 text-primary" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold tracking-tight">{formatINR(kpis.activeMrr)}</p>
            <p className="text-xs text-muted-foreground">{kpis.payingBusinesses} active paying tenants</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="font-display text-xl">Business Verification Queue</CardTitle>
            <CardDescription>{kpis.pendingVerifications} business submission(s) waiting for review.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild>
              <Link to="/admin/verifications">Review Businesses <ArrowRight className="ml-1.5 h-4 w-4" /></Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-display text-xl">Venue Listing Moderation</CardTitle>
            <CardDescription>{kpis.pendingModeration} venue listing(s) awaiting publication decision.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild>
              <Link to="/admin/moderation">Moderate Venues <ArrowRight className="ml-1.5 h-4 w-4" /></Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}