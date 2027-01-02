import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import {
  Building2,
  CalendarClock,
  CreditCard,
  GitBranch,
  Inbox,
  LayoutDashboard,
  LogOut,
  MapPin,
  Store,
} from "lucide-react";
import { ownerWorkspaceQuery } from "@/features/owner/owner-query";
import { OwnerOnboardingForm } from "@/features/owner/OwnerOnboardingForm";
import { useAuth } from "@/features/auth/auth-context";
import { StatusBadge } from "@/components/layout/StatusBadge";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/owner")({
  loader: ({ context }) => context.queryClient.ensureQueryData(ownerWorkspaceQuery),
  component: OwnerPortalLayout,
});

const OWNER_NAV = [
  { to: "/owner", label: "Overview", icon: LayoutDashboard, exact: true },
  { to: "/owner/business", label: "Business Profile", icon: Building2, exact: false },
  { to: "/owner/branches", label: "Branches", icon: GitBranch, exact: false },
  { to: "/owner/venues", label: "Venue Listings", icon: MapPin, exact: false },
  { to: "/owner/enquiries", label: "Enquiry Inbox", icon: Inbox, exact: false },
  { to: "/owner/availability", label: "Availability", icon: CalendarClock, exact: false },
  { to: "/owner/subscription", label: "Subscription", icon: CreditCard, exact: false },
] as const;

function OwnerPortalLayout() {
  const { data } = useSuspenseQuery(ownerWorkspaceQuery);
  const { profile, signOut } = useAuth();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  if (!data.business) {
    return (
      <div className="min-h-screen bg-background">
        <div className="border-b border-border bg-card px-4 py-3">
          <div className="mx-auto flex max-w-6xl items-center justify-between">
            <Link to="/" className="font-display text-xl font-semibold">Venuza Owner Portal</Link>
            <Button variant="outline" size="sm" onClick={() => void signOut()}>Sign out</Button>
          </div>
        </div>
        <OwnerOnboardingForm />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-workspace lg:flex-row">
      <aside className="flex w-full shrink-0 flex-col border-b border-sidebar-border bg-sidebar text-sidebar-foreground lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between border-b border-sidebar-border px-6 py-6">
          <div>
            <Link to="/" className="font-editorial text-3xl font-semibold tracking-[-0.05em] text-sidebar-foreground">
              Venuza
            </Link>
            <p className="text-xs text-sidebar-foreground/70">Venue Owner Portal</p>
          </div>
        </div>

        <div className="border-b border-sidebar-border px-5 py-3">
          <p className="truncate text-sm font-medium">{data.business.display_name}</p>
          <div className="mt-1.5 flex items-center gap-2">
            <StatusBadge status={data.business.verification_status} />
            <span className="text-xs text-sidebar-foreground/70">{data.subscription?.plan_name ?? "Starter"}</span>
          </div>
        </div>

        <nav className="flex gap-1.5 overflow-x-auto px-3 py-5 lg:flex-col">
          {OWNER_NAV.map((item) => {
            const Icon = item.icon;
            const active = item.exact ? pathname === item.to : pathname.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex shrink-0 items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition-colors ${
                  active
                    ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-xs"
                    : "text-sidebar-foreground/75 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="hidden border-t border-sidebar-border p-4 lg:mt-auto lg:block">
          <p className="truncate text-xs text-sidebar-foreground/70">{profile?.email}</p>
          <div className="mt-3 flex flex-col gap-2">
            <Button asChild variant="secondary" size="sm" className="w-full justify-start">
              <Link to="/venues"><Store className="mr-2 h-4 w-4" />Marketplace</Link>
            </Button>
            <Button variant="ghost" size="sm" className="w-full justify-start text-sidebar-foreground hover:bg-sidebar-accent" onClick={() => void signOut()}>
              <LogOut className="mr-2 h-4 w-4" />Sign out
            </Button>
          </div>
        </div>
      </aside>

      <main className="workspace-main min-w-0 flex-1">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-border bg-card px-4 py-4 sm:px-6 lg:px-8">
          <div className="min-w-0"><p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Business workspace</p><p className="mt-1 truncate text-sm font-medium">{OWNER_NAV.find((item) => item.exact ? pathname === item.to : pathname.startsWith(item.to))?.label ?? "Overview"}</p></div>
          <div className="flex items-center gap-3"><span className="hidden max-w-60 truncate text-xs text-muted-foreground sm:inline">{profile?.full_name || profile?.email}</span><Button asChild variant="outline" size="sm"><Link to="/venues"><Store className="h-4 w-4" /><span className="hidden sm:inline">Marketplace</span></Link></Button><Button variant="ghost" size="icon" className="lg:hidden" aria-label="Sign out" onClick={() => void signOut()}><LogOut /></Button></div>
        </div>
        <div className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}