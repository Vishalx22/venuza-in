import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { createOwnerBusiness } from "@/lib/owner.functions";
import { PUNE_LOCALITIES } from "@/lib/domain";
import { useAuth } from "@/features/auth/auth-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

export function OwnerOnboardingForm() {
  const queryClient = useQueryClient();
  const { profile, user, refreshAccount } = useAuth();
  const createBizFn = useServerFn(createOwnerBusiness);

  const [legalName, setLegalName] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [city, setCity] = useState("Pune");
  const [locality, setLocality] = useState<string>(PUNE_LOCALITIES[0]);
  const [contactEmail, setContactEmail] = useState(profile?.email ?? user?.email ?? "");
  const [contactPhone, setContactPhone] = useState(profile?.phone ?? "");
  const [gst, setGst] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await createBizFn({
        data: {
          legal_name: legalName,
          display_name: displayName,
          city,
          locality,
          contact_email: contactEmail,
          contact_phone: contactPhone,
          gst_or_reg_number: gst,
          description,
        },
      });
      await refreshAccount();
      await queryClient.invalidateQueries({ queryKey: ["owner", "workspace"] });
      toast.success("Business created and submitted for Superadmin verification!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not create business");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <Card>
        <CardHeader>
          <CardTitle className="font-display text-3xl">Onboard Your Venue Business</CardTitle>
          <CardDescription>
            Create your multi-tenant business profile to manage branches, venue listings, and customer enquiries. Starts on a 30-day Starter Trial.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="ob-display">Public Brand / Display Name</Label>
                <Input id="ob-display" required value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="Kharadi Royale Banquets" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ob-legal">Registered Legal Entity Name</Label>
                <Input id="ob-legal" required value={legalName} onChange={(e) => setLegalName(e.target.value)} placeholder="Kharadi Royale Hospitality Pvt. Ltd." />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="ob-city">City</Label>
                <Select value={city} onValueChange={setCity}>
                  <SelectTrigger id="ob-city"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Pune">Pune</SelectItem>
                    <SelectItem value="Pimpri-Chinchwad">Pimpri-Chinchwad</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Primary Locality</Label>
                <Select value={locality} onValueChange={setLocality}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {PUNE_LOCALITIES.map((loc) => (
                      <SelectItem key={loc} value={loc}>{loc}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="ob-email">Business Contact Email</Label>
                <Input id="ob-email" type="email" required value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ob-phone">Business Contact Phone</Label>
                <Input id="ob-phone" required value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} placeholder="+91 98220 00000" />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ob-gst">GSTIN / Shop Act Registration Number</Label>
              <Input id="ob-gst" value={gst} onChange={(e) => setGst(e.target.value)} placeholder="27AAAAA0000A1Z5" />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ob-desc">About Your Venue Business</Label>
              <Textarea id="ob-desc" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe your hospitality group, event expertise, and property highlights..." />
            </div>

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? "Creating workspace..." : "Create Business & Submit for Verification"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}