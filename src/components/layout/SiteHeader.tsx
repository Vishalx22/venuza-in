import { Link } from "@tanstack/react-router";
import { Building2, LogOut, ShieldCheck, UserCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth/auth-context";

export function SiteHeader() {
  const { user, profile, isSuperadmin, isOwner, signOut, loading } = useAuth();

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <Link to="/" className="flex items-center gap-2.5 text-foreground">
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary font-display text-lg font-semibold text-primary-foreground">
              V
            </span>
            <span className="font-display text-xl font-semibold tracking-tight">Venuza</span>
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium md:flex">
            <Link to="/venues" className="text-muted-foreground transition-colors hover:text-foreground">
              Explore Venues
            </Link>
            {user && (
              <Link to="/account" className="text-muted-foreground transition-colors hover:text-foreground">
                My Enquiries
              </Link>
            )}
            <Link to="/owner" className="text-muted-foreground transition-colors hover:text-foreground">
              {isOwner ? "Owner Portal" : "List Your Venue"}
            </Link>
            {isSuperadmin && (
              <Link to="/admin" className="inline-flex items-center gap-1.5 text-primary hover:opacity-80">
                <ShieldCheck className="h-4 w-4" />
                Superadmin
              </Link>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          {loading ? (
            <div className="h-9 w-24 animate-pulse rounded-md bg-muted" />
          ) : user ? (
            <div className="flex items-center gap-2">
              {isSuperadmin && (
                <Button asChild variant="outline" size="sm" className="hidden sm:inline-flex">
                  <Link to="/admin">
                    <ShieldCheck className="mr-1.5 h-4 w-4" />
                    Admin
                  </Link>
                </Button>
              )}
              {isOwner && (
                <Button asChild variant="outline" size="sm" className="hidden sm:inline-flex">
                  <Link to="/owner">
                    <Building2 className="mr-1.5 h-4 w-4" />
                    Owner Portal
                  </Link>
                </Button>
              )}
              <Button asChild variant="ghost" size="sm">
                <Link to="/account" className="max-w-[160px] truncate">
                  <UserCircle2 className="mr-1.5 h-4 w-4 shrink-0" />
                  <span className="truncate">{profile?.full_name || user.email}</span>
                </Link>
              </Button>
              <Button variant="outline" size="sm" onClick={() => void signOut()} aria-label="Sign out">
                <LogOut className="h-4 w-4 sm:mr-1.5" />
                <span className="hidden sm:inline">Sign out</span>
              </Button>
            </div>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm">
                <Link to="/auth">Sign in</Link>
              </Button>
              <Button asChild size="sm">
                <Link to="/auth" search={{ mode: "signup" }}>
                  Get started
                </Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}