import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ownerWorkspaceQuery } from "@/features/owner/owner-query";
import { updateEnquiryStatus } from "@/lib/owner.functions";
import {
  ALLOWED_ENQUIRY_TRANSITIONS,
  ENQUIRY_STATUS_LABELS,
  formatINR,
  type EnquiryStatus,
} from "@/lib/domain";
import { StatusBadge } from "@/components/layout/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/_authenticated/owner/enquiries")({
  head: () => ({
    meta: [
      { title: "Enquiry Inbox — Venuza Owner Portal" },
      { name: "description", content: "Manage customer enquiries across the 7-stage lifecycle with full audit history." },
      { property: "og:title", content: "Enquiry Inbox — Venuza" },
      { property: "og:description", content: "Track and respond to venue leads." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: OwnerEnquiriesPage,
});

function OwnerEnquiriesPage() {
  const { data } = useSuspenseQuery(ownerWorkspaceQuery);
  const queryClient = useQueryClient();
  const updateFn = useServerFn(updateEnquiryStatus);

  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [nextStatusById, setNextStatusById] = useState<Record<string, EnquiryStatus>>({});
  const [noteById, setNoteById] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  if (!data.business) return null;
  const bizId = data.business.id;

  const filtered =
    statusFilter === "all"
      ? data.enquiries
      : data.enquiries.filter((e) => e.status === statusFilter);

  async function handleTransition(enquiryId: string, currentStatus: EnquiryStatus) {
    const allowed = ALLOWED_ENQUIRY_TRANSITIONS[currentStatus];
    const target = nextStatusById[enquiryId] ?? allowed[0];
    if (!target) return;
    setBusyId(enquiryId);
    try {
      await updateFn({
        data: {
          business_id: bizId,
          enquiry_id: enquiryId,
          to_status: target,
          note: noteById[enquiryId] ?? "",
        },
      });
      setNoteById((prev) => ({ ...prev, [enquiryId]: "" }));
      await queryClient.invalidateQueries({ queryKey: ["owner", "workspace"] });
      toast.success(`Enquiry moved to ${ENQUIRY_STATUS_LABELS[target]}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update status");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold">Enquiry Inbox</h1>
          <p className="text-sm text-muted-foreground">
            Every status transition is recorded in an append-only history log. “Booking Confirmed” records owner-reported agreement only.
          </p>
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-52"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses ({data.enquiries.length})</SelectItem>
            {Object.entries(ENQUIRY_STATUS_LABELS).map(([k, label]) => (
              <SelectItem key={k} value={k}>{label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <Card><CardContent className="py-12 text-center text-sm text-muted-foreground">No enquiries match this filter.</CardContent></Card>
      ) : (
        <div className="space-y-4">
          {filtered.map((enq) => {
            const currentStatus = enq.status as EnquiryStatus;
            const allowed = ALLOWED_ENQUIRY_TRANSITIONS[currentStatus] ?? [];
            const selectedTarget = nextStatusById[enq.id] ?? allowed[0];

            return (
              <Card key={enq.id}>
                <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3 pb-3">
                  <div>
                    <CardTitle className="font-display text-xl">
                      {enq.customer_name} — {enq.event_type}
                    </CardTitle>
                    <CardDescription>
                      {enq.venues?.name} ({enq.branches?.locality}) • {enq.customer_phone} • {enq.customer_email}
                    </CardDescription>
                  </div>
                  <StatusBadge status={enq.status} />
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex flex-wrap gap-5 text-sm">
                    <span><strong>Date:</strong> {enq.date_flexible ? "Flexible" : enq.event_date ?? "TBD"}</span>
                    <span><strong>Guests:</strong> {enq.guest_count}</span>
                    {(enq.budget_min || enq.budget_max) && (
                      <span><strong>Budget:</strong> {formatINR(enq.budget_min)} – {formatINR(enq.budget_max)}</span>
                    )}
                  </div>
                  {enq.message && <p className="text-sm text-muted-foreground">{enq.message}</p>}

                  {allowed.length > 0 && (
                    <div className="grid grid-cols-1 gap-2.5 rounded-lg border border-border bg-secondary/35 p-3 sm:grid-cols-[220px_1fr_auto]">
                      <Select
                        value={selectedTarget ?? ""}
                        onValueChange={(v) =>
                          setNextStatusById((prev) => ({ ...prev, [enq.id]: v as EnquiryStatus }))
                        }
                      >
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {allowed.map((st) => (
                            <SelectItem key={st} value={st}>{ENQUIRY_STATUS_LABELS[st]}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Input
                        placeholder="Add response / site visit / quote note..."
                        value={noteById[enq.id] ?? ""}
                        onChange={(e) => setNoteById((prev) => ({ ...prev, [enq.id]: e.target.value }))}
                      />
                      <Button
                        disabled={busyId === enq.id}
                        onClick={() => void handleTransition(enq.id, currentStatus)}
                      >
                        {busyId === enq.id ? "Updating..." : "Update Status"}
                      </Button>
                    </div>
                  )}

                  {(enq.enquiry_status_history?.length ?? 0) > 0 && (
                    <div className="space-y-1 border-t border-border pt-3 text-xs text-muted-foreground">
                      <p className="font-semibold uppercase tracking-wide">Audit Trail</p>
                      {enq.enquiry_status_history.map((h) => (
                        <p key={h.id}>
                          <strong className="text-foreground">{ENQUIRY_STATUS_LABELS[h.to_status as EnquiryStatus] ?? h.to_status}</strong>
                          {h.note ? ` — ${h.note}` : ""} • {new Date(h.changed_at).toLocaleString("en-IN")}
                        </p>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}