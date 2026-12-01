import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Plus, Send } from "lucide-react";
import { ownerWorkspaceQuery } from "@/features/owner/owner-query";
import { addVenuePackage, createOwnerVenue, submitVenueForReview } from "@/lib/owner.functions";
import { EVENT_TYPES, formatINR, VENUE_TYPES } from "@/lib/domain";
import { getVenueImageSrc, VENUE_IMAGE_OPTIONS } from "@/lib/venue-images";
import { StatusBadge } from "@/components/layout/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/_authenticated/owner/venues")({
  head: () => ({
    meta: [
      { title: "Venue Listings — Venuza Owner Portal" },
      { name: "description", content: "Create and submit Pune/PCMC venue listings and indicative packages." },
      { property: "og:title", content: "Venue Listings — Venuza" },
      { property: "og:description", content: "Manage venue listings and packages." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: OwnerVenuesPage,
});

function OwnerVenuesPage() {
  const { data } = useSuspenseQuery(ownerWorkspaceQuery);
  const queryClient = useQueryClient();
  const createVenueFn = useServerFn(createOwnerVenue);
  const submitReviewFn = useServerFn(submitVenueForReview);
  const addPkgFn = useServerFn(addVenuePackage);

  const [branchId, setBranchId] = useState(data.branches?.[0]?.id ?? "");
  const [name, setName] = useState("");
  const [venueType, setVenueType] = useState<string>(VENUE_TYPES[0]);
  const [description, setDescription] = useState("");
  const [minCap, setMinCap] = useState("100");
  const [maxCap, setMaxCap] = useState("500");
  const [priceMin, setPriceMin] = useState("90000");
  const [priceMax, setPriceMax] = useState("250000");
  const [imageKey, setImageKey] = useState<string>(VENUE_IMAGE_OPTIONS[1].key);
  const [selectedEvents, setSelectedEvents] = useState<string[]>(["Wedding", "Reception", "Engagement"]);
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const [pkgVenueId, setPkgVenueId] = useState<string | null>(null);
  const [pkgName, setPkgName] = useState("");
  const [pkgPrice, setPkgPrice] = useState("");
  const [pkgGuests, setPkgGuests] = useState("250");
  const [pkgDesc, setPkgDesc] = useState("");

  if (!data.business) return null;
  const bizId = data.business.id;

  function toggleItem(list: string[], value: string, setter: (next: string[]) => void) {
    setter(list.includes(value) ? list.filter((x) => x !== value) : [...list, value]);
  }

  async function handleCreateVenue(e: React.FormEvent) {
    e.preventDefault();
    const chosenBranch = branchId || data.branches?.[0]?.id;
    if (!chosenBranch) {
      toast.error("Create a branch first before adding a venue.");
      return;
    }
    setSaving(true);
    try {
      await createVenueFn({
        data: {
          business_id: bizId,
          branch_id: chosenBranch,
          name,
          venue_type: venueType,
          description,
          event_types: selectedEvents,
          min_capacity: Number(minCap),
          max_capacity: Number(maxCap),
          indicative_price_min: Number(priceMin),
          indicative_price_max: Number(priceMax),
          cover_image_key: imageKey,
          amenity_ids: selectedAmenities,
        },
      });
      setName("");
      setDescription("");
      await queryClient.invalidateQueries({ queryKey: ["owner", "workspace"] });
      toast.success("Venue draft created. Submit it for Superadmin review when ready.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create venue");
    } finally {
      setSaving(false);
    }
  }

  async function handleSubmitReview(venueId: string) {
    try {
      await submitReviewFn({ data: { business_id: bizId, venue_id: venueId } });
      await queryClient.invalidateQueries({ queryKey: ["owner", "workspace"] });
      toast.success("Submitted to Superadmin moderation queue.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Submission failed");
    }
  }

  async function handleAddPackage(e: React.FormEvent, venueId: string) {
    e.preventDefault();
    try {
      await addPkgFn({
        data: {
          business_id: bizId,
          venue_id: venueId,
          name: pkgName,
          description: pkgDesc,
          price_amount: Number(pkgPrice),
          guest_limit: Number(pkgGuests),
        },
      });
      setPkgVenueId(null);
      setPkgName("");
      setPkgPrice("");
      setPkgDesc("");
      await queryClient.invalidateQueries({ queryKey: ["owner", "workspace"] });
      toast.success("Package added to venue.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to add package");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold">Venue Listings</h1>
        <p className="text-sm text-muted-foreground">
          Using {data.venues.length} of {data.entitlements.venueLimit} allowed listings. Only Superadmin-approved venues appear in public search.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_400px]">
        <div className="space-y-4">
          {data.venues.length === 0 ? (
            <Card><CardContent className="py-10 text-center text-sm text-muted-foreground">No venues yet. Create your first listing.</CardContent></Card>
          ) : (
            data.venues.map((v) => (
              <Card key={v.id} className="overflow-hidden">
                <div className="grid grid-cols-1 sm:grid-cols-[180px_1fr]">
                  <img
                    src={getVenueImageSrc(v.cover_image_key)}
                    alt={v.name}
                    loading="lazy"
                    width={1280}
                    height={896}
                    className="h-44 w-full object-cover sm:h-full"
                  />
                  <CardContent className="space-y-3 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h3 className="font-display text-lg font-semibold">{v.name}</h3>
                        <p className="text-xs text-muted-foreground">
                          {v.venue_type} • {v.branches?.name} ({v.branches?.locality})
                        </p>
                      </div>
                      <StatusBadge status={v.publication_status} />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {v.min_capacity}–{v.max_capacity} guests • Indicative {formatINR(v.indicative_price_min)} – {formatINR(v.indicative_price_max)}
                    </p>
                    {v.moderation_notes && (
                      <p className="rounded bg-secondary/50 px-2.5 py-1.5 text-xs text-muted-foreground">
                        Moderation note: {v.moderation_notes}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {(v.publication_status === "draft" || v.publication_status === "rejected") && (
                        <Button size="sm" onClick={() => void handleSubmitReview(v.id)}>
                          <Send className="mr-1.5 h-3.5 w-3.5" />Submit for Review
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setPkgVenueId(pkgVenueId === v.id ? null : v.id)}
                      >
                        Packages ({v.venue_packages?.length ?? 0})
                      </Button>
                    </div>

                    {pkgVenueId === v.id && (
                      <div className="mt-3 space-y-3 border-t border-border pt-3">
                        {(v.venue_packages ?? []).map((p) => (
                          <div key={p.id} className="flex items-center justify-between text-xs">
                            <span><strong>{p.name}</strong> (up to {p.guest_limit} guests)</span>
                            <span className="font-semibold">{formatINR(p.price_amount)}</span>
                          </div>
                        ))}
                        <form onSubmit={(e) => void handleAddPackage(e, v.id)} className="grid grid-cols-2 gap-2 pt-2">
                          <Input required placeholder="Package name" value={pkgName} onChange={(e) => setPkgName(e.target.value)} className="col-span-2 h-8 text-xs" />
                          <Input required type="number" min={1000} placeholder="Price (INR)" value={pkgPrice} onChange={(e) => setPkgPrice(e.target.value)} className="h-8 text-xs" />
                          <Input required type="number" min={10} placeholder="Guest limit" value={pkgGuests} onChange={(e) => setPkgGuests(e.target.value)} className="h-8 text-xs" />
                          <Input placeholder="What's included" value={pkgDesc} onChange={(e) => setPkgDesc(e.target.value)} className="col-span-2 h-8 text-xs" />
                          <Button type="submit" size="sm" className="col-span-2">Add Package</Button>
                        </form>
                      </div>
                    )}
                  </CardContent>
                </div>
              </Card>
            ))
          )}
        </div>

        <Card className="self-start">
          <CardHeader>
            <CardTitle className="font-display text-xl">Create Venue Listing</CardTitle>
            <CardDescription>Saved as a draft until submitted for moderation.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateVenue} className="space-y-3.5">
              <div className="space-y-1">
                <Label>Branch</Label>
                <Select value={branchId || data.branches[0]?.id || ""} onValueChange={setBranchId}>
                  <SelectTrigger><SelectValue placeholder="Select branch" /></SelectTrigger>
                  <SelectContent>
                    {data.branches.map((b) => (
                      <SelectItem key={b.id} value={b.id}>{b.name} ({b.locality})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label htmlFor="v-name">Venue Name</Label>
                <Input id="v-name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Emerald Courtyard Hall" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label>Venue Type</Label>
                  <Select value={venueType} onValueChange={setVenueType}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {VENUE_TYPES.map((vt) => (
                        <SelectItem key={vt} value={vt}>{vt}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>Cover Photo</Label>
                  <Select value={imageKey} onValueChange={setImageKey}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {VENUE_IMAGE_OPTIONS.map((img) => (
                        <SelectItem key={img.key} value={img.key}>{img.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="v-minc">Min Guests</Label>
                  <Input id="v-minc" type="number" min={10} required value={minCap} onChange={(e) => setMinCap(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="v-maxc">Max Guests</Label>
                  <Input id="v-maxc" type="number" min={10} required value={maxCap} onChange={(e) => setMaxCap(e.target.value)} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="v-pmin">Min Price (INR)</Label>
                  <Input id="v-pmin" type="number" min={0} required value={priceMin} onChange={(e) => setPriceMin(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="v-pmax">Max Price (INR)</Label>
                  <Input id="v-pmax" type="number" min={0} required value={priceMax} onChange={(e) => setPriceMax(e.target.value)} />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Supported Event Types</Label>
                <div className="flex flex-wrap gap-2">
                  {EVENT_TYPES.slice(0, 6).map((evt) => (
                    <label key={evt} className="flex cursor-pointer items-center gap-1.5 text-xs">
                      <Checkbox
                        checked={selectedEvents.includes(evt)}
                        onCheckedChange={() => toggleItem(selectedEvents, evt, setSelectedEvents)}
                      />
                      {evt}
                    </label>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Amenities</Label>
                <div className="grid grid-cols-2 gap-1.5">
                  {data.amenities.map((am) => (
                    <label key={am.id} className="flex cursor-pointer items-center gap-1.5 text-xs">
                      <Checkbox
                        checked={selectedAmenities.includes(am.id)}
                        onCheckedChange={() => toggleItem(selectedAmenities, am.id, setSelectedAmenities)}
                      />
                      <span className="truncate">{am.name}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <Label htmlFor="v-desc">Description</Label>
                <Textarea id="v-desc" required rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe architecture, dining areas, lighting, and parking..." />
              </div>

              <Button type="submit" className="w-full" disabled={saving || data.branches.length === 0}>
                <Plus className="mr-1.5 h-4 w-4" />
                {saving ? "Creating..." : "Create Venue Draft"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}