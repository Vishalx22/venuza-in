import { useState } from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ArrowLeft, Calendar, CheckCircle2, Heart, Info, MapPin, Users } from "lucide-react";
import {
  getPublishedVenueBySlug,
  submitEnquiry,
  toggleFavouriteVenue,
} from "@/lib/marketplace.functions";
import { EVENT_TYPES, formatINR } from "@/lib/domain";
import { getVenueImageSrc } from "@/lib/venue-images";
import { useAuth } from "@/features/auth/auth-context";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/venues/$slug")({
  loader: async ({ params }) => {
    const venue = await getPublishedVenueBySlug({ data: { slug: params.slug } });
    if (!venue) throw notFound();
    return { venue };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `${loaderData?.venue.name ?? "Venue"} — Venuza Pune` },
      {
        name: "description",
        content: loaderData?.venue.description.slice(0, 155) ?? "Verified event venue on Venuza.",
      },
      { property: "og:title", content: `${loaderData?.venue.name ?? "Venue"} — Venuza` },
      {
        property: "og:description",
        content: loaderData?.venue.description.slice(0, 155) ?? "Send a structured enquiry on Venuza.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: VenueDetailPage,
});

function VenueDetailPage() {
  const { venue } = Route.useLoaderData();
  const { user, profile } = useAuth();
  const submitEnquiryFn = useServerFn(submitEnquiry);
  const toggleFavFn = useServerFn(toggleFavouriteVenue);

  const [saved, setSaved] = useState(false);
  const [eventType, setEventType] = useState(venue.event_types[0] ?? "Wedding");
  const [eventDate, setEventDate] = useState("");
  const [dateFlexible, setDateFlexible] = useState(false);
  const [guestCount, setGuestCount] = useState(String(venue.min_capacity));
  const [budgetMin, setBudgetMin] = useState(String(venue.indicative_price_min));
  const [budgetMax, setBudgetMax] = useState(String(venue.indicative_price_max));
  const [customerName, setCustomerName] = useState(profile?.full_name ?? "");
  const [customerEmail, setCustomerEmail] = useState(profile?.email ?? user?.email ?? "");
  const [customerPhone, setCustomerPhone] = useState(profile?.phone ?? "");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  async function handleSave() {
    if (!user) {
      toast.info("Sign in to save favourite venues.");
      return;
    }
    try {
      const res = await toggleFavFn({ data: { venue_id: venue.id } });
      setSaved(res.saved);
      toast.success(res.saved ? "Saved to your favourites" : "Removed from favourites");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update favourite");
    }
  }

  async function handleEnquirySubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      toast.error("Please sign in to submit an enquiry.");
      return;
    }
    setSubmitting(true);
    try {
      const payload: {
        venue_id: string;
        customer_name: string;
        customer_email: string;
        customer_phone: string;
        event_type: string;
        event_date?: string;
        date_flexible: boolean;
        guest_count: number;
        budget_min?: number;
        budget_max?: number;
        message: string;
      } = {
        venue_id: venue.id,
        customer_name: customerName || profile?.full_name || "Guest",
        customer_email: customerEmail || user.email || "",
        customer_phone: customerPhone || profile?.phone || "",
        event_type: eventType,
        date_flexible: dateFlexible,
        guest_count: Number(guestCount),
        message,
      };
      if (eventDate) payload.event_date = eventDate;
      if (Number(budgetMin) > 0) payload.budget_min = Number(budgetMin);
      if (Number(budgetMax) > 0) payload.budget_max = Number(budgetMax);

      const res = await submitEnquiryFn({ data: payload });
      setSubmittedId(res.id);
      toast.success("Enquiry submitted to the venue owner!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to submit enquiry");
    } finally {
      setSubmitting(false);
    }
  }

  const activePackages = (venue.venue_packages ?? []).filter((p) => p.active);
  const amenitiesList = (venue.venue_amenities ?? [])
    .map((va) => va.amenities)
    .filter((a): a is NonNullable<typeof a> => a != null);

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-5 flex items-center justify-between">
          <Link to="/venues" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-4 w-4" />
            Back to venues
          </Link>
          <Button variant="outline" size="sm" onClick={() => void handleSave()}>
            <Heart className={`mr-1.5 h-4 w-4 ${saved ? "fill-primary text-primary" : ""}`} />
            {saved ? "Saved" : "Save Venue"}
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_400px]">
          <div className="space-y-8">
            <div className="overflow-hidden rounded-3xl border border-border">
              <img
                src={getVenueImageSrc(venue.cover_image_key)}
                alt={venue.name}
                width={1280}
                height={896}
                fetchPriority="high"
                className="aspect-[16/10] w-full object-cover"
              />
            </div>

            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="secondary">{venue.venue_type}</Badge>
                <Badge variant="outline">Verified Business: {venue.businesses?.display_name}</Badge>
              </div>
              <h1 className="section-title text-4xl sm:text-5xl">{venue.name}</h1>
              <div className="flex flex-wrap gap-5 text-sm text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-primary" />
                  {venue.branches?.address_line_1}, {venue.branches?.locality}, {venue.branches?.city} {venue.branches?.postal_code}
                </span>
                <span className="flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-primary" />
                  {venue.min_capacity}–{venue.max_capacity} guests
                </span>
              </div>
              <p className="text-base leading-relaxed text-muted-foreground">{venue.description}</p>
            </div>

            <div className="space-y-3 border-t border-border pt-6">
              <h2 className="font-editorial text-3xl font-medium">Amenities & Facilities</h2>
              <div className="flex flex-wrap gap-2">
                {amenitiesList.map((am) => (
                  <Badge key={am.id} variant="secondary" className="px-3 py-1 text-sm font-normal">
                    {am.name}
                  </Badge>
                ))}
              </div>
            </div>

            <div className="space-y-4 border-t border-border pt-6">
              <div>
                <h2 className="font-editorial text-3xl font-medium">Indicative Packages</h2>
                <p className="text-sm text-muted-foreground">
                  Indicative INR pricing shown for planning only. Final quotes and availability are confirmed directly by the venue owner.
                </p>
              </div>
              {activePackages.length === 0 ? (
                <p className="text-sm text-muted-foreground">Custom packages available upon enquiry.</p>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {activePackages.map((pkg) => (
                    <Card key={pkg.id}>
                      <CardHeader className="pb-2">
                        <CardTitle className="font-display text-lg">{pkg.name}</CardTitle>
                        <CardDescription>Up to {pkg.guest_limit} guests</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-2">
                        <p className="text-2xl font-semibold text-primary">{formatINR(pkg.price_amount)}</p>
                        <p className="text-sm text-muted-foreground">{pkg.description}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>

            {(venue.availability_blocks?.length ?? 0) > 0 && (
              <div className="space-y-3 border-t border-border pt-6">
                <h2 className="font-editorial text-3xl font-medium">Informational Availability Notes</h2>
                <p className="text-xs text-muted-foreground">
                  Owner-maintained informational holds. Dates not listed here are not automatically reserved—always confirm with the owner.
                </p>
                <div className="space-y-2">
                  {venue.availability_blocks.map((blk) => (
                    <div key={blk.id} className="flex items-start gap-3 rounded-lg border border-border bg-secondary/40 p-3 text-sm">
                      <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                      <div>
                        <p className="font-medium">
                          {blk.start_date} to {blk.end_date} ({blk.block_type.replace(/_/g, " ")})
                        </p>
                        {blk.note && <p className="text-muted-foreground">{blk.note}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <aside className="lg:sticky lg:top-24 lg:self-start">
            <Card className="border-t-4 border-t-primary shadow-sm">
              <CardHeader>
                <CardTitle className="font-display text-2xl">Send Event Enquiry</CardTitle>
                <CardDescription>
                  Indicative range: {formatINR(venue.indicative_price_min)} – {formatINR(venue.indicative_price_max)}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {submittedId ? (
                  <div className="space-y-4 rounded-lg border border-border bg-secondary/40 p-4">
                    <div className="flex items-center gap-2 text-primary">
                      <CheckCircle2 className="h-5 w-5" />
                      <p className="font-semibold">Enquiry received</p>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Your structured enquiry has been routed to <strong>{venue.businesses?.display_name}</strong>. Track owner updates from your account.
                    </p>
                    <Button asChild className="w-full">
                      <Link to="/account">View My Enquiries</Link>
                    </Button>
                  </div>
                ) : !user ? (
                  <div className="space-y-4">
                    <p className="text-sm text-muted-foreground">
                      Sign in to submit a verified enquiry and track responses, site visits, and quotes in one place.
                    </p>
                    <Button asChild className="w-full">
                      <Link to="/auth" search={{ redirect: `/venues/${venue.slug}` }}>
                        Sign in to Enquire
                      </Link>
                    </Button>
                  </div>
                ) : (
                  <form onSubmit={handleEnquirySubmit} className="space-y-3.5">
                    <div className="space-y-1">
                      <Label>Event Type</Label>
                      <Select value={eventType} onValueChange={setEventType}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {EVENT_TYPES.map((et) => (
                            <SelectItem key={et} value={et}>{et}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label htmlFor="enq-date">Preferred Date</Label>
                        <Input
                          id="enq-date"
                          type="date"
                          value={eventDate}
                          onChange={(e) => setEventDate(e.target.value)}
                          disabled={dateFlexible}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor="enq-guests">Guest Count</Label>
                        <Input
                          id="enq-guests"
                          type="number"
                          min={10}
                          max={10000}
                          required
                          value={guestCount}
                          onChange={(e) => setGuestCount(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Checkbox
                        id="date-flex"
                        checked={dateFlexible}
                        onCheckedChange={(v) => setDateFlexible(Boolean(v))}
                      />
                      <Label htmlFor="date-flex" className="text-xs font-normal text-muted-foreground">
                        My event date is flexible
                      </Label>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label htmlFor="b-min">Min Budget (INR)</Label>
                        <Input id="b-min" type="number" min={0} value={budgetMin} onChange={(e) => setBudgetMin(e.target.value)} />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor="b-max">Max Budget (INR)</Label>
                        <Input id="b-max" type="number" min={0} value={budgetMax} onChange={(e) => setBudgetMax(e.target.value)} />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor="c-name">Your Name</Label>
                      <Input
                        id="c-name"
                        required
                        value={customerName || profile?.full_name || ""}
                        onChange={(e) => setCustomerName(e.target.value)}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label htmlFor="c-phone">Phone</Label>
                        <Input
                          id="c-phone"
                          required
                          value={customerPhone || profile?.phone || ""}
                          onChange={(e) => setCustomerPhone(e.target.value)}
                          placeholder="+91 98220..."
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor="c-email">Email</Label>
                        <Input
                          id="c-email"
                          type="email"
                          required
                          value={customerEmail || user.email || ""}
                          onChange={(e) => setCustomerEmail(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor="enq-msg">Requirements (optional)</Label>
                      <Textarea
                        id="enq-msg"
                        rows={3}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Catering preferences, parking needs, site visit timing..."
                      />
                    </div>

                    <div className="flex items-start gap-2 rounded-md bg-secondary/60 p-2.5 text-xs text-muted-foreground">
                      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                      <span>
                        An enquiry is not a confirmed booking or payment. The venue owner confirms availability and final pricing directly with you.
                      </span>
                    </div>

                    <Button type="submit" className="w-full" disabled={submitting}>
                      {submitting ? "Submitting..." : "Submit Enquiry"}
                    </Button>
                  </form>
                )}
              </CardContent>
            </Card>
          </aside>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}