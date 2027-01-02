import { Link } from "@tanstack/react-router";
import { ArrowUpRight, MapPin } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-secondary/50">
      <div className="mx-auto max-w-7xl px-4 pb-6 pt-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 pb-12 md:grid-cols-[2fr_1fr_1fr]">
          <div>
            <Link to="/" className="font-editorial text-4xl font-semibold tracking-[-0.06em] text-primary">venuza<span className="text-brass">.</span></Link>
            <p className="mt-4 max-w-sm text-sm leading-7 text-muted-foreground">Beautiful spaces. Meaningful occasions. Discover your venue and connect directly with the people behind it.</p>
            <p className="mt-4 flex items-center gap-2 text-xs font-medium text-primary"><MapPin className="h-3.5 w-3.5" />Pune & Pimpri-Chinchwad</p>
          </div>
          <div><h3 className="text-xs font-bold uppercase tracking-widest">Discover</h3><div className="mt-5 flex flex-col items-start gap-4 text-sm text-muted-foreground"><Link to="/venues" className="hover:text-primary">Explore Venues</Link><Link to="/account" className="hover:text-primary">My Enquiries</Link><Link to="/auth" className="hover:text-primary">Sign In</Link></div></div>
          <div><h3 className="text-xs font-bold uppercase tracking-widest">For businesses</h3><div className="mt-5 flex flex-col items-start gap-4 text-sm text-muted-foreground"><Link to="/owner" className="flex items-center gap-2 hover:text-primary">Owner Portal<ArrowUpRight className="h-3.5 w-3.5" /></Link><Link to="/owner/subscription" className="hover:text-primary">Plans & Subscriptions</Link><Link to="/console" className="hover:text-primary">Operator Console</Link></div></div>
        </div>
        <div className="flex flex-col justify-between gap-3 border-t border-border pt-6 text-xs leading-5 text-muted-foreground sm:flex-row">
          <p>© {new Date().getFullYear()} Venuza. Every occasion deserves a great venue.</p>
          <p className="max-w-md sm:text-right">Enquiries are not reservations. Owners confirm availability and terms directly.</p>
        </div>
      </div>
    </footer>
  );
}
