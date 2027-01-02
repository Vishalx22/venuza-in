import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Star } from "lucide-react";
import { adminDashboardQuery } from "@/features/admin/admin-query";
import { moderateVenueListing } from "@/lib/admin.functions";
import { formatINR } from "@/lib/domain";
import { getVenueImageSrc } from "@/lib/venue-images";
import { StatusBadge } from "@/components/layout/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_authenticated/admin/moderation")({
  head: () => ({
    meta: [
      { title: "Venue Moderation — Venuza Superadmin" },
      { name: "description", content: "Approve, publish, feature, reject, or suspend venue listings." },
      { property: "og:title", content: "Venue Moderation — Venuza Admin" },
      { property: "og:description", content: "Moderate public venue listings." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AdminModerationPage,
});

function AdminModerationPage() {
  const { data, isLoading } = useQuery(adminDashboardQuery);
  const queryClient = useQueryClient();
  const moderateFn = useServerFn(moderateVenueListing);

  const [notesById, setNotesById] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  if (isLoading || !data) return <p className="text-sm text-muted-foreground">Loading moderation queue...</p>;

  async function act(
    venueId: string,
    status: "published" | "rejected" | "suspended",
    featured?: boolean,
  ) {
    setBusyId(venueId);
    try {
      const payload: {
        venue_id: string;
        publication_status: "published" | "rejected" | "suspended";
        notes: string;
        is_featured?: boolean;
      } = {
        venue_id: venueId,
        publication_status: status,
        notes: notesById[venueId] ?? "",
      };
      if (typeof featured === "boolean") payload.is_featured = featured;
      await moderateFn({ data: payload });
      await queryClient.invalidateQueries({ queryKey: ["admin", "dashboard"] });
      toast.success(`Venue status updated to ${status}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Moderation failed");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold">Venue Listing Moderation</h1>
        <p className="text-sm text-muted-foreground">
          Listings can be published only when their parent business is verified and approved.
        </p>
      </div>

      <div className="space-y-4">
        {data.venues.map((v) => (
          <Card key={v.id} className="overflow-hidden">
            <div className="grid grid-cols-1 sm:grid-cols-[190px_1fr]">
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
                      Business: {v.businesses?.display_name} ({v.businesses?.verification_status}) • {v.branches?.locality}, {v.branches?.city}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {v.is_featured && <StatusBadge status="featured" />}
                    <StatusBadge status={v.publication_status} />
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">
                  {v.venue_type} • {v.min_capacity}–{v.max_capacity} guests • {formatINR(v.indicative_price_min)} – {formatINR(v.indicative_price_max)}
                </p>
                <div className="flex flex-col gap-2 pt-1 sm:flex-row">
                  <Input
                    placeholder="Moderation note (optional)"
                    value={notesById[v.id] ?? ""}
                    onChange={(e) => setNotesById((p) => ({ ...p, [v.id]: e.target.value }))}
                    className="flex-1"
                  />
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" disabled={busyId === v.id} onClick={() => void act(v.id, "published")}>
                      Approve & Publish
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busyId === v.id}
                      onClick={() => void act(v.id, v.publication_status === "published" ? "published" : "published", !v.is_featured)}
                    >
                      <Star className="mr-1 h-3.5 w-3.5" />
                      {v.is_featured ? "Unfeature" : "Feature"}
                    </Button>
                    <Button size="sm" variant="destructive" disabled={busyId === v.id} onClick={() => void act(v.id, "suspended")}>
                      Suspend
                    </Button>
                  </div>
                </div>
              </CardContent>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}