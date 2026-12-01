import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Calendar, Plus, Trash2 } from "lucide-react";
import { ownerWorkspaceQuery } from "@/features/owner/owner-query";
import { createAvailabilityBlock, deleteAvailabilityBlock } from "@/lib/owner.functions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/_authenticated/owner/availability")({
  head: () => ({
    meta: [
      { title: "Availability Calendar — Venuza Owner Portal" },
      { name: "description", content: "Maintain informational venue availability holds and maintenance blocks." },
      { property: "og:title", content: "Availability — Venuza" },
      { property: "og:description", content: "Informational venue availability calendar." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: OwnerAvailabilityPage,
});

function OwnerAvailabilityPage() {
  const { data } = useSuspenseQuery(ownerWorkspaceQuery);
  const queryClient = useQueryClient();
  const createFn = useServerFn(createAvailabilityBlock);
  const deleteFn = useServerFn(deleteAvailabilityBlock);

  const [venueId, setVenueId] = useState(data.venues?.[0]?.id ?? "");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [blockType, setBlockType] = useState<"owner_hold" | "maintenance" | "tentative_event">("tentative_event");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  if (!data.business) return null;
  const bizId = data.business.id;

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const chosenVenue = venueId || data.venues?.[0]?.id;
    if (!chosenVenue) {
      toast.error("Create a venue first.");
      return;
    }
    setSaving(true);
    try {
      await createFn({
        data: {
          business_id: bizId,
          venue_id: chosenVenue,
          start_date: startDate,
          end_date: endDate || startDate,
          block_type: blockType,
          note,
        },
      });
      setStartDate("");
      setEndDate("");
      setNote("");
      await queryClient.invalidateQueries({ queryKey: ["owner", "workspace"] });
      toast.success("Informational availability block added.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not add block");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(blockId: string) {
    try {
      await deleteFn({ data: { business_id: bizId, block_id: blockId } });
      await queryClient.invalidateQueries({ queryKey: ["owner", "workspace"] });
      toast.success("Availability block removed.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not remove block");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold">Informational Availability</h1>
        <p className="text-sm text-muted-foreground">
          Mark dates under maintenance or tentative hold. Customer-facing copy clearly notes that availability is informational and never a guaranteed reservation.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-3">
          {data.availabilityBlocks.length === 0 ? (
            <Card><CardContent className="py-10 text-center text-sm text-muted-foreground">No availability blocks recorded.</CardContent></Card>
          ) : (
            data.availabilityBlocks.map((blk) => (
              <Card key={blk.id}>
                <CardContent className="flex items-start justify-between gap-4 pt-6">
                  <div className="space-y-1">
                    <p className="flex items-center gap-2 font-medium">
                      <Calendar className="h-4 w-4 text-primary" />
                      {blk.venues?.name} • {blk.start_date} to {blk.end_date}
                    </p>
                    <p className="text-xs capitalize text-muted-foreground">
                      {blk.block_type.replace(/_/g, " ")}{blk.note ? ` — ${blk.note}` : ""}
                    </p>
                  </div>
                  <Button variant="ghost" size="icon" aria-label="Remove block" onClick={() => void handleDelete(blk.id)}>
                    <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive" />
                  </Button>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        <Card className="self-start">
          <CardHeader>
            <CardTitle className="font-display text-xl">Add Availability Hold</CardTitle>
            <CardDescription>Displayed as an informational note on your public venue page.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="space-y-3.5">
              <div className="space-y-1">
                <Label>Venue</Label>
                <Select value={venueId || data.venues[0]?.id || ""} onValueChange={setVenueId}>
                  <SelectTrigger><SelectValue placeholder="Select venue" /></SelectTrigger>
                  <SelectContent>
                    {data.venues.map((v) => (
                      <SelectItem key={v.id} value={v.id}>{v.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="av-start">Start Date</Label>
                  <Input id="av-start" type="date" required value={startDate} onChange={(e) => setStartDate(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="av-end">End Date</Label>
                  <Input id="av-end" type="date" required value={endDate} onChange={(e) => setEndDate(e.target.value)} />
                </div>
              </div>
              <div className="space-y-1">
                <Label>Hold Type</Label>
                <Select value={blockType} onValueChange={(v) => setBlockType(v as typeof blockType)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="tentative_event">Tentative Event</SelectItem>
                    <SelectItem value="owner_hold">Owner Hold</SelectItem>
                    <SelectItem value="maintenance">Maintenance</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="av-note">Note</Label>
                <Input id="av-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Evening wedding reception hold" />
              </div>
              <Button type="submit" className="w-full" disabled={saving || data.venues.length === 0}>
                <Plus className="mr-1.5 h-4 w-4" />
                {saving ? "Saving..." : "Add Block"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}