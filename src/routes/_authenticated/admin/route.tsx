import { createFileRoute, Link, Outlet, redirect, useRouterState } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import {
  Building2,
  ClipboardCheck,
  CreditCard,
  FileClock,
  LayoutDashboard,
  LogOut,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Store,
} from "lucide-react";
import { useAuth } from "@/features/auth/auth-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const Route = createFileRoute("/_authenticated/admin")({
  beforeLoad: async ({ context }) => {
    const { data } = await supabase.rpc("has_role", { _user_id: context.authUser.id, _role: "superadmin" });
    if (!data) throw redirect({ to: "/console" });
  },
  component: AdminPortalLayout,
});

const ADMIN_NAV = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { to: "/admin/verifications", label: "Verifications", icon: Building2, exact: false },
  { to: "/admin/moderation", label: "Venue Moderation", icon: ClipboardCheck, exact: false },
  { to: "/admin/plans", label: "Subscription Plans", icon: Sliders, exact: false },
  { to: "/admin/subscriptions", label: "Tenant Billing", icon: CreditCard, exact: false },
  { to: "/admin/audit", label: "Audit Logs", icon: FileClock, exact: false },
] as const;

function AdminPortalLayout() {
  const { loading, isSuperadmin, profile, signOut } = useAuth();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  if (loading) {
    return <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">Verifying Superadmin privileges...</div>;
  }

  if (!isSuperadmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-4">
        <Card className="max-w-md">
          <CardHeader>
            <div className="flex items-center gap-2 text-destructive">
              <ShieldAlert className="h-5 w-5" />
              <CardTitle className="font-display text-xl">Superadmin Access Required</CardTitle>
            </div>
            <CardDescription>
              Your account ({profile?.email}) does not have Superadmin permissions. Platform operations are restricted to authorized Venuza operators.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex gap-2">
            <Button asChild variant="outline"><Link to="/">Back to Marketplace</Link></Button>
            <Button variant="ghost" onClick={() => void signOut()}>Switch Account</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-workspace lg:flex-row">
      <aside className="flex w-full shrink-0 flex-col border-b border-sidebar-border bg-sidebar text-sidebar-foreground lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:border-b-0 lg:border-r">
        <div className="border-b border-sidebar-border px-6 py-6">
          <Link to="/" className="flex items-center gap-2 font-editorial text-3xl font-semibold tracking-[-0.05em] text-sidebar-foreground">
            <ShieldCheck className="h-5 w-5 text-sidebar-primary" />
            Venuza Admin
          </Link>
          <p className="mt-0.5 text-xs text-sidebar-foreground/70">Superadmin Operations</p>
        </div>

        <nav className="flex gap-1.5 overflow-x-auto px-3 py-5 lg:flex-col">
          {ADMIN_NAV.map((item) => {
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
          <div className="min-w-0"><p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Platform workspace</p><p className="mt-1 truncate text-sm font-medium">{ADMIN_NAV.find((item) => item.exact ? pathname === item.to : pathname.startsWith(item.to))?.label ?? "Overview"}</p></div>
          <div className="flex items-center gap-3"><span className="hidden max-w-60 truncate text-xs text-muted-foreground sm:inline">{profile?.full_name || profile?.email}</span><Button asChild variant="outline" size="sm"><Link to="/venues"><Store className="h-4 w-4" /><span className="hidden sm:inline">Marketplace</span></Link></Button><Button variant="ghost" size="icon" className="lg:hidden" aria-label="Sign out" onClick={() => void signOut()}><LogOut /></Button></div>
        </div>
        <div className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}