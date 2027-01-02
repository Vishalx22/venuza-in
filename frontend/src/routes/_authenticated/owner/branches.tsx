import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { MapPin, Plus, Trash2 } from "lucide-react";
import { ownerWorkspaceQuery } from "@/features/owner/owner-query";
import { createOwnerBranch, deleteOwnerBranch } from "@/lib/owner.functions";
import { PUNE_LOCALITIES } from "@/lib/domain";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/_authenticated/owner/branches")({
  head: () => ({
    meta: [
      { title: "Branches — Venuza Owner Portal" },
      { name: "description", content: "Manage physical venue branches within your subscription plan limits." },
      { property: "og:title", content: "Branches — Venuza" },
      { property: "og:description", content: "Multi-branch management for venue owners." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: OwnerBranchesPage,
});

function OwnerBranchesPage() {
  const { data } = useSuspenseQuery(ownerWorkspaceQuery);
  const queryClient = useQueryClient();
  const createFn = useServerFn(createOwnerBranch);
  const deleteFn = useServerFn(deleteOwnerBranch);

  const [name, setName] = useState("");
  const [locality, setLocality] = useState<string>(PUNE_LOCALITIES[0]);
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("Pune");
  const [postalCode, setPostalCode] = useState("");
  const [phone, setPhone] = useState(data.business?.contact_phone ?? "");
  const [saving, setSaving] = useState(false);

  if (!data.business) return null;
  const bizId = data.business.id;
  const used = data.branches.length;
  const limit = data.entitlements.branchLimit;
  const atLimit = used >= limit;

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await createFn({
        data: {
          business_id: bizId,
          name,
          locality,
          address_line_1: address,
          city,
          state: "Maharashtra",
          postal_code: postalCode,
          phone,
        },
      });
      setName("");
      setAddress("");
      setPostalCode("");
      await queryClient.invalidateQueries({ queryKey: ["owner", "workspace"] });
      toast.success("Branch added successfully.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not add branch");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(branchId: string) {
    try {
      await deleteFn({ data: { business_id: bizId, branch_id: branchId } });
      await queryClient.invalidateQueries({ queryKey: ["owner", "workspace"] });
      toast.success("Branch removed.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Cannot remove branch with active enquiries");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold">Branches</h1>
          <p className="text-sm text-muted-foreground">
            Each physical location is managed under your business tenant and enforced by your plan entitlements.
          </p>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link to="/owner/subscription">Manage Plan Limits</Link>
        </Button>
      </div>

      <Card>
        <CardContent className="space-y-2 pt-6">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium">Branch Entitlement Usage ({data.subscription?.plan_name ?? "Starter"})</span>
            <span className="font-semibold">{used} of {limit} used</span>
          </div>
          <Progress value={Math.min(100, (used / Math.max(1, limit)) * 100)} />
          {atLimit && (
            <p className="text-xs text-destructive">
              You have reached your branch limit ({used}/{limit}). Upgrade your subscription to add additional branches.
            </p>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-3">
          {data.branches.length === 0 ? (
            <Card><CardContent className="py-10 text-center text-sm text-muted-foreground">No branches created yet.</CardContent></Card>
          ) : (
            data.branches.map((br) => (
              <Card key={br.id}>
                <CardContent className="flex items-start justify-between gap-4 pt-6">
                  <div className="space-y-1">
                    <h3 className="font-display text-lg font-semibold">{br.name}</h3>
                    <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                      <MapPin className="h-3.5 w-3.5" />
                      {br.address_line_1}, {br.locality}, {br.city} {br.postal_code}
                    </p>
                    <p className="text-xs text-muted-foreground">Phone: {br.phone}</p>
                  </div>
                  <Button variant="ghost" size="icon" aria-label="Delete branch" onClick={() => void handleDelete(br.id)}>
                    <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive" />
                  </Button>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        <Card className="self-start">
          <CardHeader>
            <CardTitle className="font-display text-xl">Add New Branch</CardTitle>
            <CardDescription>Server-enforced against your active subscription quota.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="space-y-3.5">
              <div className="space-y-1">
                <Label htmlFor="br-name">Branch Name</Label>
                <Input id="br-name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Kharadi Banquet Wing" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label>City</Label>
                  <Select value={city} onValueChange={setCity}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Pune">Pune</SelectItem>
                      <SelectItem value="Pimpri-Chinchwad">Pimpri-Chinchwad</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>Locality</Label>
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
              <div className="space-y-1">
                <Label htmlFor="br-addr">Street Address</Label>
                <Input id="br-addr" required value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Plot 12, EON Road" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="br-pin">Postal Code</Label>
                  <Input id="br-pin" required value={postalCode} onChange={(e) => setPostalCode(e.target.value)} placeholder="411014" />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="br-phone">Phone</Label>
                  <Input id="br-phone" required value={phone} onChange={(e) => setPhone(e.target.value)} />
                </div>
              </div>
              <Button type="submit" className="w-full" disabled={saving}>
                <Plus className="mr-1.5 h-4 w-4" />
                {saving ? "Adding..." : "Create Branch"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}