import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ownerWorkspaceQuery } from "@/features/owner/owner-query";
import { updateOwnerBusiness } from "@/lib/owner.functions";
import { StatusBadge } from "@/components/layout/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/_authenticated/owner/business")({
  head: () => ({
    meta: [
      { title: "Business Profile — Venuza Owner Portal" },
      { name: "description", content: "Manage your venue business registration and verification status." },
      { property: "og:title", content: "Business Profile — Venuza" },
      { property: "og:description", content: "Manage your venue business profile." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: OwnerBusinessPage,
});

function OwnerBusinessPage() {
  const { data } = useSuspenseQuery(ownerWorkspaceQuery);
  const queryClient = useQueryClient();
  const updateFn = useServerFn(updateOwnerBusiness);

  const biz = data.business;
  const [displayName, setDisplayName] = useState(biz?.display_name ?? "");
  const [legalName, setLegalName] = useState(biz?.legal_name ?? "");
  const [city, setCity] = useState(biz?.city ?? "Pune");
  const [locality, setLocality] = useState(biz?.locality ?? "");
  const [contactEmail, setContactEmail] = useState(biz?.contact_email ?? "");
  const [contactPhone, setContactPhone] = useState(biz?.contact_phone ?? "");
  const [gst, setGst] = useState(biz?.gst_or_reg_number ?? "");
  const [description, setDescription] = useState(biz?.description ?? "");
  const [saving, setSaving] = useState(false);

  if (!biz) return null;

  async function handleSave(resubmit = false) {
    if (!biz) return;
    setSaving(true);
    try {
      await updateFn({
        data: {
          business_id: biz.id,
          display_name: displayName,
          legal_name: legalName,
          city,
          locality,
          contact_email: contactEmail,
          contact_phone: contactPhone,
          gst_or_reg_number: gst,
          description,
          resubmit_verification: resubmit,
        },
      });
      await queryClient.invalidateQueries({ queryKey: ["owner", "workspace"] });
      toast.success(resubmit ? "Profile updated and resubmitted for verification." : "Business profile saved.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save business");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold">Business Profile & Verification</h1>
          <p className="text-sm text-muted-foreground">Tenant ID: {biz.id}</p>
        </div>
        <StatusBadge status={biz.verification_status} />
      </div>

      {biz.verification_notes && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Verification Review Notes</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">{biz.verification_notes}</CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="font-display text-xl">Registered Details</CardTitle>
          <CardDescription>Keep your legal entity, GSTIN, and contact details accurate for Superadmin review.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="bp-display">Display Name</Label>
              <Input id="bp-display" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="bp-legal">Legal Entity Name</Label>
              <Input id="bp-legal" value={legalName} onChange={(e) => setLegalName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="bp-city">City</Label>
              <Input id="bp-city" value={city} onChange={(e) => setCity(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="bp-locality">Locality</Label>
              <Input id="bp-locality" value={locality} onChange={(e) => setLocality(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="bp-email">Contact Email</Label>
              <Input id="bp-email" type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="bp-phone">Contact Phone</Label>
              <Input id="bp-phone" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="bp-gst">GSTIN / Registration Number</Label>
            <Input id="bp-gst" value={gst} onChange={(e) => setGst(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="bp-desc">Description</Label>
            <Textarea id="bp-desc" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div className="flex flex-wrap gap-3">
            <Button disabled={saving} onClick={() => void handleSave(false)}>
              {saving ? "Saving..." : "Save Changes"}
            </Button>
            {(biz.verification_status === "changes_requested" || biz.verification_status === "rejected") && (
              <Button variant="secondary" disabled={saving} onClick={() => void handleSave(true)}>
                Save & Resubmit for Verification
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}