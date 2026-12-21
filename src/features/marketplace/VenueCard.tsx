import { Link } from "@tanstack/react-router";
import { ArrowUpRight, MapPin, Users } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatINR } from "@/lib/domain";
import { getVenueImageSrc } from "@/lib/venue-images";

export interface MarketplaceVenueItem {
  id: string;
  name: string;
  slug: string;
  description: string;
  venue_type: string;
  event_types: string[];
  min_capacity: number;
  max_capacity: number;
  indicative_price_min: number | string;
  indicative_price_max: number | string;
  cover_image_key: string;
  is_featured: boolean;
  branches: {
    name: string;
    locality: string;
    city: string;
  } | null;
  businesses: {
    display_name: string;
  } | null;
}

export function VenueCard({ venue }: { venue: MarketplaceVenueItem }) {
  const imgSrc = getVenueImageSrc(venue.cover_image_key);
  const locationLabel = venue.branches
    ? `${venue.branches.locality}, ${venue.branches.city}`
    : "Pune";

  return (
    <Link to="/venues/$slug" params={{ slug: venue.slug }} className="group block">
      <Card className="overflow-hidden border-border/70 bg-card shadow-none transition-all duration-300 hover:-translate-y-1 hover:border-primary/25 hover:shadow-lg">
        <div className="relative aspect-[4/3] overflow-hidden bg-muted">
          <img
            src={imgSrc}
            alt={venue.name}
            loading="lazy"
            width={1280}
            height={896}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
          <div className="absolute left-3 top-3 flex gap-1.5">
            <Badge variant="secondary" className="bg-background/90 text-foreground backdrop-blur-sm">
              {venue.venue_type}
            </Badge>
          </div>
        </div>
        <CardContent className="space-y-4 p-5">
          <div className="space-y-1">
            <h3 className="font-editorial text-2xl font-medium leading-snug text-foreground group-hover:text-primary">
              {venue.name}
            </h3>
            <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              <span>{locationLabel}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-4 text-xs">
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <Users className="h-3.5 w-3.5" />
              {venue.min_capacity}–{venue.max_capacity} guests
            </span>
            <span className="font-semibold text-primary">
              From {formatINR(venue.indicative_price_min)}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs font-semibold text-primary"><span>Discover this venue</span><ArrowUpRight className="h-4 w-4" /></div>
        </CardContent>
      </Card>
    </Link>
  );
}