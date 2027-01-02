import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { Building2, Calendar, Heart, ShieldCheck, Users } from "lucide-react";
import { listMyCustomerData } from "@/lib/marketplace.functions";
import { formatINR } from "@/lib/domain";
import { getVenueImageSrc } from "@/lib/venue-images";
import { useAuth } from "@/features/auth/auth-context";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { StatusBadge } from "@/components/layout/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const myCustomerDataQuery = queryOptions({
  queryKey: ["customer", "account"],
  queryFn: () => listMyCustomerData(),
});

export const Route = createFileRoute("/_authenticated/account")({
  loader: ({ context }) => context.queryClient.ensureQueryData(myCustomerDataQuery),
  head: () => ({
    meta: [
      { title: "My Enquiries & Favourites — Venuza" },
      { name: "description", content: "Track your event venue enquiries and saved favourites on Venuza." },
      { property: "og:title", content: "My Enquiries — Venuza" },
      { property: "og:description", content: "Track your venue enquiries and owner responses." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CustomerAccountPage,
});

function CustomerAccountPage() {
  const { data } = useSuspenseQuery(myCustomerDataQuery);
  const { profile, user, isOwner, isSuperadmin } = useAuth();

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="eyebrow mb-3">Your personal workspace</p>
            <h1 className="font-editorial text-4xl font-medium tracking-tight">
              Welcome, {profile?.full_name || user?.email}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {user?.email} {profile?.phone ? `• ${profile.phone}` : ""}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {isSuperadmin && (
              <Button asChild variant="outline">
                <Link to="/admin"><ShieldCheck className="mr-1.5 h-4 w-4" />Superadmin Portal</Link>
              </Button>
            )}
            <Button asChild variant={isOwner ? "default" : "outline"}>
              <Link to="/owner"><Building2 className="mr-1.5 h-4 w-4" />{isOwner ? "Owner Portal" : "List a Venue Business"}</Link>
            </Button>
          </div>
        </div>

        <Tabs defaultValue="enquiries" className="mt-8">
          <TabsList>
            <TabsTrigger value="enquiries">My Enquiries ({data.enquiries.length})</TabsTrigger>
            <TabsTrigger value="favourites">Saved Venues ({data.favourites.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="enquiries" className="mt-6 space-y-4">
            {data.enquiries.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <p className="font-display text-xl font-semibold">No enquiries yet</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Explore verified Pune & PCMC venues and send your first enquiry.
                  </p>
                  <Button asChild className="mt-4">
                    <Link to="/venues">Browse Venues</Link>
                  </Button>
                </CardContent>
              </Card>
            ) : (
              data.enquiries.map((enq) => (
                <Card key={enq.id}>
                  <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
                    <div>
                      <CardTitle className="font-display text-xl">
                        {enq.venues?.name ?? "Venue"}
                      </CardTitle>
                      <CardDescription>
                        {enq.businesses?.display_name} • {enq.branches?.locality}, {enq.branches?.city}
                      </CardDescription>
                    </div>
                    <StatusBadge status={enq.status} />
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex flex-wrap gap-5 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1.5">
                        <Calendar className="h-4 w-4" />
                        {enq.date_flexible ? "Flexible date" : enq.event_date ?? "TBD"} ({enq.event_type})
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Users className="h-4 w-4" />
                        {enq.guest_count} guests
                      </span>
                      {(enq.budget_min || enq.budget_max) && (
                        <span>
                          Budget: {formatINR(enq.budget_min)} – {formatINR(enq.budget_max)}
                        </span>
                      )}
                    </div>
                    {enq.message && <p className="text-sm text-foreground">{enq.message}</p>}
                    {(enq.enquiry_status_history?.length ?? 0) > 0 && (
                      <div className="rounded-xl border border-border/60 bg-secondary/40 p-4">
                        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          Status Timeline
                        </p>
                        <ul className="mt-2 space-y-1.5 text-xs">
                          {enq.enquiry_status_history.map((h) => (
                            <li key={h.id} className="flex flex-wrap items-center justify-between gap-2">
                              <span>
                                <strong className="capitalize">{h.to_status.replace(/_/g, " ")}</strong>
                                {h.note ? ` — ${h.note}` : ""}
                              </span>
                              <span className="text-muted-foreground">
                                {new Date(h.changed_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>

          <TabsContent value="favourites" className="mt-6">
            {data.favourites.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <Heart className="mx-auto h-8 w-8 text-muted-foreground" />
                  <p className="mt-2 font-display text-xl font-semibold">No saved venues yet</p>
                  <Button asChild variant="outline" className="mt-4">
                    <Link to="/venues">Explore Venues</Link>
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                {data.favourites.map((fav) =>
                  fav.venues ? (
                    <Link key={fav.venue_id} to="/venues/$slug" params={{ slug: fav.venues.slug }}>
                      <Card className="overflow-hidden transition-shadow hover:shadow-md">
                        <img
                          src={getVenueImageSrc(fav.venues.cover_image_key)}
                          alt={fav.venues.name}
                          loading="lazy"
                          width={1280}
                          height={896}
                          className="aspect-[16/10] w-full object-cover"
                        />
                        <CardContent className="p-4">
                          <h3 className="font-display text-lg font-semibold">{fav.venues.name}</h3>
                          <p className="text-sm text-muted-foreground">
                            {fav.venues.branches?.locality}, {fav.venues.branches?.city}
                          </p>
                          <p className="mt-2 text-sm font-medium">
                            From {formatINR(fav.venues.indicative_price_min)}
                          </p>
                        </CardContent>
                      </Card>
                    </Link>
                  ) : null,
                )}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}