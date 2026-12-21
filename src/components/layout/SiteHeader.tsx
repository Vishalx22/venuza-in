import { Link } from "@tanstack/react-router";
import { ArrowUpRight, LogOut, Menu, ShieldCheck, UserCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useAuth } from "@/features/auth/auth-context";

export function SiteHeader() {
  const { user, profile, isSuperadmin, isOwner, signOut, loading } = useAuth();
  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/95 backdrop-blur-xl">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link to="/" className="shrink-0 font-editorial text-3xl font-semibold tracking-[-0.06em] text-primary">venuza<span className="text-brass">.</span></Link>
        <nav aria-label="Main navigation" className="hidden items-center gap-7 text-sm font-medium lg:flex">
          <Link to="/venues" className="text-muted-foreground transition-colors hover:text-primary" activeProps={{ className: "text-primary" }}>Explore Venues</Link>
          {user && <Link to="/account" className="text-muted-foreground hover:text-primary">My Enquiries</Link>}
          <Link to="/owner" className="text-muted-foreground hover:text-primary">{isOwner ? "Owner Portal" : "For Venue Owners"}</Link>
          {isSuperadmin && <Link to="/admin" className="inline-flex items-center gap-1.5 text-primary"><ShieldCheck className="h-4 w-4" />Superadmin</Link>}
        </nav>
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          {loading ? <div className="h-10 w-24 animate-pulse rounded-lg bg-muted" /> : user ? (
            <>
              <Button asChild variant="ghost" size="sm" className="max-w-36 sm:max-w-48"><Link to="/account"><UserCircle2 /><span className="truncate">{profile?.full_name || user.email}</span></Link></Button>
              <Button variant="outline" size="icon" onClick={() => void signOut()} aria-label="Sign out"><LogOut /></Button>
            </>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm"><Link to="/auth">Sign in</Link></Button>
              <Button asChild size="sm" className="hidden sm:inline-flex"><Link to="/auth" search={{ mode: "signup" }}>Get started<ArrowUpRight /></Link></Button>
            </>
          )}
          <Sheet>
            <SheetTrigger asChild><Button variant="outline" size="icon" className="lg:hidden" aria-label="Open navigation"><Menu /></Button></SheetTrigger>
            <SheetContent>
              <SheetHeader><SheetTitle className="font-editorial text-3xl text-primary">venuza.</SheetTitle><SheetDescription>Your next occasion starts here.</SheetDescription></SheetHeader>
              <nav aria-label="Mobile navigation" className="mt-8 flex flex-col gap-2">
                <SheetClose asChild><Link to="/venues" className="rounded-lg p-3 text-sm font-medium hover:bg-accent">Explore Venues</Link></SheetClose>
                <SheetClose asChild><Link to="/owner" className="rounded-lg p-3 text-sm font-medium hover:bg-accent">{isOwner ? "Owner Portal" : "For Venue Owners"}</Link></SheetClose>
                {user && <SheetClose asChild><Link to="/account" className="rounded-lg p-3 text-sm font-medium hover:bg-accent">My Enquiries</Link></SheetClose>}
                {isSuperadmin && <SheetClose asChild><Link to="/admin" className="rounded-lg p-3 text-sm font-medium hover:bg-accent">Superadmin</Link></SheetClose>}
                {!user && <SheetClose asChild><Link to="/auth" search={{ mode: "signup" }} className="mt-4 rounded-lg bg-primary p-3 text-center text-sm font-semibold text-primary-foreground">Get started</Link></SheetClose>}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
