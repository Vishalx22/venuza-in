import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight, Check, Search } from "lucide-react";
import { listPublishedVenues, listPublicCatalog } from "@/lib/marketplace.functions";
import { EVENT_TYPES, formatINR, PUNE_LOCALITIES } from "@/lib/domain";
import { heroCourtyard } from "@/lib/venue-images";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { VenueCard, type MarketplaceVenueItem } from "@/features/marketplace/VenueCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const featuredVenuesQuery = queryOptions({
  queryKey: ["marketplace", "featured"],
  queryFn: () => listPublishedVenues({ data: { featured_only: true } }),
});

const publicCatalogQuery = queryOptions({
  queryKey: ["marketplace", "catalog"],
  queryFn: () => listPublicCatalog(),
});

export const Route = createFileRoute("/")({
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(featuredVenuesQuery),
      context.queryClient.ensureQueryData(publicCatalogQuery),
    ]);
  },
  head: () => ({
    meta: [
      { title: "Venuza — Event Venues & Banquet Discovery in Pune & PCMC" },
      {
        name: "description",
        content:
          "Discover verified wedding lawns, banquet halls, and corporate venues in Pune & Pimpri-Chinchwad. Send structured enquiries directly to venue owners.",
      },
      { property: "og:title", content: "Venuza — Event Venues in Pune & PCMC" },
      {
        property: "og:description",
        content:
          "Compare verified Pune & Pimpri-Chinchwad event venues and send structured enquiries for free.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const navigate = useNavigate();
  const { data: featured } = useSuspenseQuery(featuredVenuesQuery);
  const { data: catalog } = useSuspenseQuery(publicCatalogQuery);

  const [locality, setLocality] = useState("all");
  const [eventType, setEventType] = useState("all");

  function handleQuickSearch(e: React.FormEvent) {
    e.preventDefault();
    const searchParams: { locality?: string; event_type?: string } = {};
    if (locality !== "all") searchParams.locality = locality;
    if (eventType !== "all") searchParams.event_type = eventType;
    void navigate({ to: "/venues", search: searchParams });
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader />

      <section className="relative overflow-hidden">
        <img
          src={heroCourtyard}
          alt="Twilight wedding courtyard lawn in Pune"
          width={1536}
          height={896}
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="hero-scrim absolute inset-0" />
        <div className="relative mx-auto max-w-7xl px-4 py-24 sm:px-6 sm:py-32 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-brass">
            Pune & Pimpri-Chinchwad
          </p>
          <h1 className="mt-4 max-w-3xl font-display text-5xl font-semibold leading-[1.06] tracking-tight text-hero-foreground sm:text-6xl lg:text-7xl">
            Extraordinary venues, direct enquiries.
          </h1>
          <p className="mt-5 max-w-xl text-base text-hero-foreground/85 sm:text-lg">
            Compare verified banquet halls, heritage lawns, and rooftop terraces across Pune. Send structured event enquiries directly to venue owners—free for guests.
          </p>

          <form
            onSubmit={handleQuickSearch}
            className="mt-8 grid max-w-2xl grid-cols-1 gap-3 rounded-xl bg-background/95 p-3 shadow-lg backdrop-blur sm:grid-cols-[1fr_1fr_auto]"
          >
            <Select value={locality} onValueChange={setLocality}>
              <SelectTrigger aria-label="Locality">
                <SelectValue placeholder="All Pune & PCMC localities" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Pune & PCMC</SelectItem>
                {PUNE_LOCALITIES.map((loc) => (
                  <SelectItem key={loc} value={loc}>{loc}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={eventType} onValueChange={setEventType}>
              <SelectTrigger aria-label="Event type">
                <SelectValue placeholder="Any event type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All event types</SelectItem>
                {EVENT_TYPES.map((evt) => (
                  <SelectItem key={evt} value={evt}>{evt}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button type="submit" size="lg" className="w-full sm:w-auto">
              <Search className="mr-2 h-4 w-4" />
              Find Venues
            </Button>
          </form>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
              Featured verified venues
            </h2>
            <p className="mt-1.5 text-muted-foreground">
              Every listing is published only after business verification and moderation review.
            </p>
          </div>
          <Button asChild variant="outline">
            <Link to="/venues">
              Browse all venues
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {(featured as unknown as MarketplaceVenueItem[]).slice(0, 6).map((venue) => (
            <VenueCard key={venue.id} venue={venue} />
          ))}
        </div>
      </section>

      <section className="border-y border-border bg-secondary/40">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <h2 className="font-display text-3xl font-semibold tracking-tight">
            How Venuza works
          </h2>
          <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-3">
            <div>
              <p className="font-display text-2xl font-semibold text-primary">01</p>
              <h3 className="mt-2 font-display text-xl font-semibold">Shortlist with clarity</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Filter Pune & PCMC venues by locality, guest capacity, amenities, and indicative INR pricing.
              </p>
            </div>
            <div>
              <p className="font-display text-2xl font-semibold text-primary">02</p>
              <h3 className="mt-2 font-display text-xl font-semibold">Send structured enquiries</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Share event date, guest count, and budget once. Your enquiry routes directly to the verified business.
              </p>
            </div>
            <div>
              <p className="font-display text-2xl font-semibold text-primary">03</p>
              <h3 className="mt-2 font-display text-xl font-semibold">Confirm directly with owners</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Track responses and site visits in your account. Zero booking commissions—owners confirm terms directly.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-3xl font-semibold tracking-tight">
              For venue owners & hospitality groups
            </h2>
            <p className="mt-1.5 text-muted-foreground">
              Transparent recurring SaaS subscriptions with multi-branch entitlements and zero booking commission.
            </p>
          </div>
          <Button asChild>
            <Link to="/owner">Open Owner Portal</Link>
          </Button>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {catalog.plans.map((plan) => (
            <Card key={plan.id} className="flex flex-col justify-between">
              <CardHeader>
                <CardTitle className="font-display text-xl">{plan.name}</CardTitle>
                <CardDescription>{plan.description}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-3xl font-semibold text-foreground">
                  {formatINR(plan.price_amount)}
                  <span className="text-sm font-normal text-muted-foreground">
                    /{plan.billing_interval === "annual" ? "yr" : "mo"}
                  </span>
                </p>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-primary" />
                    Up to {plan.branch_limit} {plan.branch_limit === 1 ? "branch" : "branches"}
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-primary" />
                    Up to {plan.venue_limit} venue listings
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-primary" />
                    {plan.analytics_access ? "Performance analytics included" : "Core enquiry inbox"}
                  </li>
                </ul>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
