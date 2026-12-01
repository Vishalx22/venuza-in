import { Link } from "@tanstack/react-router";

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-secondary/40">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
        <div className="space-y-1.5">
          <p className="font-display text-lg font-semibold text-foreground">Venuza</p>
          <p className="max-w-md text-sm text-muted-foreground">
            Venue discovery and structured enquiry management for Pune & Pimpri-Chinchwad. Enquiries are
            leads, not confirmed reservations—owners confirm availability and terms directly.
          </p>
        </div>
        <div className="flex flex-wrap gap-6 text-sm text-muted-foreground">
          <Link to="/venues" className="hover:text-foreground">Explore Venues</Link>
          <Link to="/owner" className="hover:text-foreground">Owner Portal</Link>
          <Link to="/admin" className="hover:text-foreground">Superadmin</Link>
          <Link to="/auth" className="hover:text-foreground">Sign In</Link>
        </div>
      </div>
    </footer>
  );
}