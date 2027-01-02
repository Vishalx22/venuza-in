import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { adminDashboardQuery } from "@/features/admin/admin-query";
import { reviewBusinessVerification } from "@/lib/admin.functions";
import { StatusBadge } from "@/components/layout/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_authenticated/admin/verifications")({
  head: () => ({
    meta: [
      { title: "Business Verifications — Venuza Superadmin" },
      { name: "description", content: "Approve, request changes, or reject venue business onboarding submissions." },
      { property: "og:title", content: "Business Verifications — Venuza Admin" },
      { property: "og:description", content: "Superadmin business verification queue." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AdminVerificationsPage,
});

function AdminVerificationsPage() {
  const { data, isLoading } = useQuery(adminDashboardQuery);
  const queryClient = useQueryClient();
  const reviewFn = useServerFn(reviewBusinessVerification);

  const [notesById, setNotesById] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  if (isLoading || !data) return <p className="text-sm text-muted-foreground">Loading verification queue...</p>;

  async function decide(businessId: string, decision: "approved" | "changes_requested" | "rejected") {
    const note = (notesById[businessId] ?? "").trim() || `Marked ${decision.replace(/_/g, " ")} by Superadmin.`;
    setBusyId(businessId);
    try {
      await reviewFn({ data: { business_id: businessId, decision, notes: note } });
      await queryClient.invalidateQueries({ queryKey: ["admin", "dashboard"] });
      toast.success(`Business marked as ${decision.replace(/_/g, " ")}. Audit log recorded.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Verification action failed");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold">Business Verification Queue</h1>
        <p className="text-sm text-muted-foreground">
          Verify GST/registration credentials before a tenant’s listings can be published publicly. Every decision is logged in the audit trail.
        </p>
      </div>

      <div className="space-y-4">
        {data.businesses.map((biz) => (
          <Card key={biz.id}>
            <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3 pb-3">
              <div>
                <CardTitle className="font-display text-xl">{biz.display_name}</CardTitle>
                <CardDescription>
                  Legal: {biz.legal_name} • {biz.locality}, {biz.city} • GST/Reg: {biz.gst_or_reg_number || "Not provided"}
                </CardDescription>
              </div>
              <StatusBadge status={biz.verification_status} />
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Contact: {biz.contact_email} • {biz.contact_phone}
              </p>
              {biz.description && <p className="text-sm">{biz.description}</p>}
              {biz.verification_notes && (
                <p className="rounded bg-secondary/50 px-3 py-1.5 text-xs text-muted-foreground">
                  Latest note: {biz.verification_notes}
                </p>
              )}
              <div className="flex flex-col gap-2 pt-2 sm:flex-row">
                <Input
                  placeholder="Verification note / reason (recorded in audit log)"
                  value={notesById[biz.id] ?? ""}
                  onChange={(e) => setNotesById((p) => ({ ...p, [biz.id]: e.target.value }))}
                  className="flex-1"
                />
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" disabled={busyId === biz.id} onClick={() => void decide(biz.id, "approved")}>
                    Approve
                  </Button>
                  <Button size="sm" variant="outline" disabled={busyId === biz.id} onClick={() => void decide(biz.id, "changes_requested")}>
                    Request Changes
                  </Button>
                  <Button size="sm" variant="destructive" disabled={busyId === biz.id} onClick={() => void decide(biz.id, "rejected")}>
                    Reject
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}