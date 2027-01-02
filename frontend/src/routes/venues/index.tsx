import { useWebMCP } from "use-webmcp-tool";
import { runWebMCPTool } from "@/lib/webmcp-telemetry";
import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { RotateCcw, Search } from "lucide-react";
import { listPublishedVenues, listPublicCatalog } from "@/lib/marketplace.functions";
import { EVENT_TYPES, PUNE_LOCALITIES, VENUE_TYPES } from "@/lib/domain";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { VenueCard, type MarketplaceVenueItem } from "@/features/marketplace/VenueCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const venuesSearchSchema = z.object({
  q: z.string().optional(),
  locality: z.string().optional(),
  venue_type: z.string().optional(),
  event_type: z.string().optional(),
  min_guests: z.coerce.number().optional(),
  max_price: z.coerce.number().optional(),
  amenity_code: z.string().optional(),
});

const catalogOptions = queryOptions({
  queryKey: ["marketplace", "catalog"],
  queryFn: () => listPublicCatalog(),
});

export const Route = createFileRoute("/venues/")({
  validateSearch: venuesSearchSchema,
  loaderDeps: ({ search }) => search,
  loader: async ({ context, deps }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(catalogOptions),
      context.queryClient.ensureQueryData({
        queryKey: ["marketplace", "venues", deps],
        queryFn: () => listPublishedVenues({ data: deps }),
      }),
    ]);
  },
  head: () => ({
    meta: [
      { title: "Explore Venues in Pune & PCMC — Venuza" },
      {
        name: "description",
        content:
          "Filter verified banquet halls, wedding lawns, rooftop terraces, and conference halls in Pune & Pimpri-Chinchwad.",
      },
      { property: "og:title", content: "Explore Venues in Pune & PCMC — Venuza" },
      { property: "og:description", content: "Compare capacity, amenities, and indicative pricing." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: VenuesDirectoryPage,
});

function VenuesDirectoryPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const { data: catalog } = useSuspenseQuery(catalogOptions);
  const { data: venues = [], isFetching } = useQuery({
    queryKey: ["marketplace", "venues", search],
    queryFn: () => listPublishedVenues({ data: search }),
  });

  const [keyword, setKeyword] = useState(search.q ?? "");

  useWebMCP({
    name: "read_visible_venues",
    description: "Read the venues currently shown in this directory, respecting the active filters.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, untrustedContentHint: true },
    execute: () => runWebMCPTool("read_visible_venues", () => {
      if (isFetching) return "Venue results are loading. Try again when loading finishes.";
      return venues.length ? venues.map((v) => `${v.id}: ${v.name}; ${v.branches?.locality ?? ""}; capacity ${v.max_capacity}`).join("\n") : "No venues match the current filters.";
    }),
  });

  function updateFilter(patch: Partial<z.infer<typeof venuesSearchSchema>>) {
    const next = { ...search, ...patch };
    const cleaned: Record<string, string | number> = {};
    for (const [k, v] of Object.entries(next)) {
      if (v !== undefined && v !== "" && v !== "all" && v !== 0) {
        cleaned[k] = v;
      }
    }
    void navigate({ to: "/venues", search: cleaned });
  }

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 pb-8">
          <p className="eyebrow">Find your perfect space</p>
          <h1 className="section-title text-4xl sm:text-5xl">
            Pune & PCMC Venues
          </h1>
          <p className="text-muted-foreground">
            Showing {venues.length} verified {venues.length === 1 ? "venue" : "venues"} accepting enquiries.
          </p>
        </div>

        <div className="grid items-start gap-7 lg:grid-cols-[260px_minmax(0,1fr)]">
        <section aria-label="Venue filters" className="grid grid-cols-1 gap-5 rounded-2xl border border-border bg-card p-5 sm:grid-cols-2 lg:sticky lg:top-24 lg:grid-cols-1">
          <div className="flex items-center justify-between border-b border-border pb-4 sm:col-span-2 lg:col-span-1"><h2 className="text-sm font-semibold">Refine your search</h2><Search className="h-4 w-4 text-primary" /></div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateFilter({ q: keyword.trim() || undefined });
            }}
            className="sm:col-span-2 lg:col-span-1"
          >
            <Label htmlFor="search-q" className="text-xs text-muted-foreground">Search keyword</Label>
            <div className="mt-1 flex gap-2">
              <Input
                id="search-q"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Ballroom, Baner, Courtyard..."
              />
              <Button type="submit" size="icon" aria-label="Search">
                <Search className="h-4 w-4" />
              </Button>
            </div>
          </form>

          <div>
            <Label className="text-xs text-muted-foreground">Locality</Label>
            <Select value={search.locality ?? "all"} onValueChange={(v) => updateFilter({ locality: v })}>
              <SelectTrigger className="mt-1"><SelectValue placeholder="All" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All localities</SelectItem>
                {PUNE_LOCALITIES.map((loc) => (
                  <SelectItem key={loc} value={loc}>{loc}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-xs text-muted-foreground">Event Type</Label>
            <Select value={search.event_type ?? "all"} onValueChange={(v) => updateFilter({ event_type: v })}>
              <SelectTrigger className="mt-1"><SelectValue placeholder="All" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All events</SelectItem>
                {EVENT_TYPES.map((ev) => (
                  <SelectItem key={ev} value={ev}>{ev}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-xs text-muted-foreground">Venue Type</Label>
            <Select value={search.venue_type ?? "all"} onValueChange={(v) => updateFilter({ venue_type: v })}>
              <SelectTrigger className="mt-1"><SelectValue placeholder="All" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All types</SelectItem>
                {VENUE_TYPES.map((vt) => (
                  <SelectItem key={vt} value={vt}>{vt}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-xs text-muted-foreground">Amenity</Label>
            <Select value={search.amenity_code ?? "all"} onValueChange={(v) => updateFilter({ amenity_code: v })}>
              <SelectTrigger className="mt-1"><SelectValue placeholder="Any" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Any amenity</SelectItem>
                {catalog.amenities.map((am) => (
                  <SelectItem key={am.code} value={am.code}>{am.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="min-guests" className="text-xs text-muted-foreground">Min Guests</Label>
            <Input
              id="min-guests"
              type="number"
              min={0}
              className="mt-1"
              placeholder="e.g. 200"
              defaultValue={search.min_guests ?? ""}
              onBlur={(e) => updateFilter({ min_guests: Number(e.target.value) || undefined })}
            />
          </div>

          <div>
            <Label htmlFor="max-price" className="text-xs text-muted-foreground">Max Budget (INR)</Label>
            <Input
              id="max-price"
              type="number"
              min={0}
              step={10000}
              className="mt-1"
              placeholder="e.g. 200000"
              defaultValue={search.max_price ?? ""}
              onBlur={(e) => updateFilter({ max_price: Number(e.target.value) || undefined })}
            />
          </div>

          <div className="flex items-end">
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={() => {
                setKeyword("");
                void navigate({ to: "/venues", search: {} });
              }}
            >
              <RotateCcw className="mr-1.5 h-4 w-4" />
              Reset
            </Button>
          </div>
        </section>

        <section aria-label="Venue results" className="min-w-0">
          {isFetching && venues.length === 0 ? (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-80 animate-pulse rounded-xl bg-muted" />
              ))}
            </div>
          ) : venues.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border py-16 text-center">
              <p className="font-display text-xl font-semibold">No matching venues found</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Try broadening your locality, guest count, or budget filters.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-2">
              {(venues as unknown as MarketplaceVenueItem[]).map((venue) => (
                <VenueCard key={venue.id} venue={venue} />
              ))}
            </div>
          )}
        </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}