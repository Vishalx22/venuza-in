import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight, ArrowUpRight, Check, MapPin, Search, ShieldCheck, Sparkles, MessageSquare, CalendarCheck } from "lucide-react";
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

      <section className="mx-auto max-w-7xl px-4 pb-10 pt-8 sm:px-6 lg:px-8 lg:pb-14 lg:pt-12">
        <div className="grid items-center gap-10 lg:grid-cols-[1.05fr_1fr] lg:gap-12">
          <div className="py-3 lg:py-8">
            <p className="eyebrow flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-brass" />Exceptional spaces. Local connections.</p>
            <h1 className="section-title mt-6 text-5xl text-foreground sm:text-6xl lg:text-[4.6rem]">A beautiful venue.<br />A <span className="italic text-primary">memorable</span><br />occasion.</h1>
            <p className="mt-6 max-w-md text-base leading-7 text-muted-foreground">From intimate celebrations to grand gatherings. Find your perfect space in Pune & PCMC, and connect directly with its owner.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Button asChild size="lg"><Link to="/venues">Explore venues<ArrowUpRight /></Link></Button>
              <Button asChild variant="outline" size="lg"><Link to="/owner">List your venue</Link></Button>
            </div>
            <div className="mt-8 flex items-center gap-2 text-xs text-muted-foreground"><ShieldCheck className="h-4 w-4 text-primary" /><span>Verified businesses</span><span className="mx-2 text-border">/</span><span>Free enquiries. Direct connections.</span></div>
          </div>
          <div className="relative">
            <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] lg:aspect-[5/6]">
              <img src={heroCourtyard} alt="Twilight wedding courtyard lawn in Pune" width={1536} height={896} fetchPriority="high" className="h-full w-full object-cover" />
              <div className="hero-scrim absolute inset-0" />
              <div className="absolute left-6 top-6 inline-flex items-center gap-2 rounded-full border border-hero-foreground/30 bg-background/90 px-4 py-2 text-xs font-medium text-primary backdrop-blur"><Sparkles className="h-3.5 w-3.5" />Spaces worth celebrating</div>
              <div className="absolute bottom-7 left-7 right-7 text-hero-foreground"><p className="text-[10px] font-semibold uppercase tracking-[0.2em]">Find your kind of extraordinary</p><p className="mt-2 font-editorial text-3xl">Room for every moment.</p><p className="mt-3 flex items-center gap-1.5 text-xs text-hero-foreground/85"><MapPin className="h-3.5 w-3.5" />Pune & Pimpri-Chinchwad</p></div>
            </div>
          </div>
        </div>
        <form onSubmit={handleQuickSearch} className="relative mt-8 grid gap-5 rounded-2xl border border-border bg-card p-5 shadow-sm sm:grid-cols-[1fr_1fr_auto] sm:items-end sm:p-6 lg:mt-10">
          <div><p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Where is your occasion?</p><Select value={locality} onValueChange={setLocality}><SelectTrigger aria-label="Locality" className="h-11 border-0 bg-secondary/60 shadow-none"><MapPin className="mr-1 h-4 w-4 text-primary" /><SelectValue placeholder="All Pune & PCMC localities" /></SelectTrigger><SelectContent><SelectItem value="all">All Pune & PCMC</SelectItem>{PUNE_LOCALITIES.map((loc) => <SelectItem key={loc} value={loc}>{loc}</SelectItem>)}</SelectContent></Select></div>
          <div><p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">What are you planning?</p><Select value={eventType} onValueChange={setEventType}><SelectTrigger aria-label="Event type" className="h-11 border-0 bg-secondary/60 shadow-none"><CalendarCheck className="mr-1 h-4 w-4 text-primary" /><SelectValue placeholder="Any event type" /></SelectTrigger><SelectContent><SelectItem value="all">All event types</SelectItem>{EVENT_TYPES.map((evt) => <SelectItem key={evt} value={evt}>{evt}</SelectItem>)}</SelectContent></Select></div>
          <Button type="submit" size="lg" className="h-11"><Search />Find Venues</Button>
        </form>
      </section>
      <div className="border-y border-border bg-secondary/40"><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-5 sm:px-6 lg:px-8"><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">For life's many occasions</p>{["Weddings", "Corporate events", "Celebrations", "Private gatherings"].map((occasion) => <span key={occasion} className="font-editorial text-lg text-primary">{occasion}</span>)}</div></div>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow mb-3">The venue edit</p>
            <h2 className="section-title text-3xl sm:text-4xl">
              Exceptional spaces, closer to you
            </h2>
            <p className="mt-1.5 text-muted-foreground">
              Explore featured venues from verified businesses across Pune & PCMC.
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

      <section className="border-y border-border bg-secondary/50">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <p className="eyebrow mb-3">Simple by design</p>
          <h2 className="section-title text-3xl sm:text-4xl">
            Your occasion. Three simple steps.
          </h2>
          <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-3">
            <div className="border-t border-primary/20 pt-6">
              <div className="mb-5 flex items-center justify-between"><Search className="h-6 w-6 text-primary" /><p className="font-editorial text-3xl text-primary/40">01</p></div>
              <h3 className="mt-2 font-display text-xl font-semibold">Shortlist with clarity</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Filter Pune & PCMC venues by locality, guest capacity, amenities, and indicative INR pricing.
              </p>
            </div>
            <div className="border-t border-primary/20 pt-6">
              <div className="mb-5 flex items-center justify-between"><MessageSquare className="h-6 w-6 text-primary" /><p className="font-editorial text-3xl text-primary/40">02</p></div>
              <h3 className="mt-2 font-display text-xl font-semibold">Send structured enquiries</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Share event date, guest count, and budget once. Your enquiry routes directly to the verified business.
              </p>
            </div>
            <div className="border-t border-primary/20 pt-6">
              <div className="mb-5 flex items-center justify-between"><CalendarCheck className="h-6 w-6 text-primary" /><p className="font-editorial text-3xl text-primary/40">03</p></div>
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
            <p className="eyebrow mb-3">Built for your business</p>
            <h2 className="section-title text-3xl sm:text-4xl">
              Great spaces deserve to be discovered.
            </h2>
            <p className="mt-1.5 text-muted-foreground">
              One workspace for your listings, branches, and enquiries. Zero booking commission.
            </p>
          </div>
          <Button asChild>
            <Link to="/owner">Open Owner Portal</Link>
          </Button>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {catalog.plans.map((plan) => (
            <Card key={plan.id} className="flex flex-col justify-between border-t-2 border-t-primary/30">
              <CardHeader>
                <CardTitle className="text-lg">{plan.name}</CardTitle>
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

      <section className="mx-auto mb-16 max-w-7xl px-4 sm:px-6 lg:px-8"><div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-primary px-7 py-12 text-primary-foreground sm:flex-row sm:items-center sm:px-12"><div><p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-primary-foreground/65">Make room for something special</p><h2 className="mt-3 font-editorial text-3xl sm:text-4xl">Your next chapter starts here.</h2></div><Button asChild size="lg" variant="secondary"><Link to="/venues">Find your venue<ArrowUpRight /></Link></Button></div></section>
      <SiteFooter />
    </div>
  );
}
