import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, LockKeyhole, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/features/auth/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/console")({
  head: () => ({
    meta: [
      { title: "Venuza Console" },
      { name: "robots", content: "noindex, nofollow" },
      { name: "description", content: "Secure operator sign-in for the Venuza platform." },
      { property: "og:title", content: "Venuza Console" },
      { property: "og:description", content: "Secure operator sign-in for the Venuza platform." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ConsolePage,
});

function ConsolePage() {
  const navigate = useNavigate();
  const { user, loading, isSuperadmin, refreshAccount, signOut } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && user && isSuperadmin) void navigate({ to: "/admin", replace: true });
  }, [loading, user, isSuperadmin, navigate]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error || !data.user) {
      setSubmitting(false);
      toast.error("Invalid console credentials.");
      return;
    }
    const { data: ok } = await supabase.rpc("has_role", { _user_id: data.user.id, _role: "superadmin" });
    if (!ok) {
      await supabase.auth.signOut();
      setSubmitting(false);
      toast.error("This account is not authorised for the platform console.");
      return;
    }
    await refreshAccount();
    setSubmitting(false);
    void navigate({ to: "/admin", replace: true });
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-sidebar p-4 text-sidebar-foreground">
      <div className="w-full max-w-md">
        <Link to="/" className="mb-8 inline-flex items-center gap-2 text-xs text-sidebar-foreground/65 hover:text-sidebar-foreground"><ArrowLeft className="h-3.5 w-3.5" />Back to marketplace</Link>
        <p className="mb-10 font-editorial text-4xl font-semibold tracking-[-0.06em]">venuza<span className="text-sidebar-primary">.</span></p>
        <div className="rounded-2xl border border-sidebar-border bg-card p-7 text-foreground shadow-2xl sm:p-9">
        <div className="mb-8 flex items-center gap-3">
          <ShieldCheck className="h-12 w-12 rounded-xl bg-accent p-3 text-primary" />
          <div>
            <h1 className="font-display text-2xl font-semibold tracking-tight">Venuza Console</h1>
            <p className="mt-1 text-xs text-muted-foreground">Platform operators only</p>
          </div>
        </div>
        {user && !loading && !isSuperadmin ? (
          <div className="space-y-4 text-sm text-muted-foreground">
            <p>You are signed in with an account that cannot access the console.</p>
            <Button className="w-full" onClick={() => void signOut()}>Sign out</Button>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="space-y-5">
            <div className="space-y-1.5">
              <Label htmlFor="console-email">Username (email)</Label>
              <Input id="console-email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} className="border-input bg-background" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="console-password">Password</Label>
              <Input id="console-password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className="border-input bg-background" />
            </div>
            <Button type="submit" disabled={submitting} className="h-11 w-full">
              {submitting ? "Verifying..." : "Enter console"}
            </Button>
          </form>
        )}
        <p className="mt-6 flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground"><LockKeyhole className="h-3.5 w-3.5" />Restricted to authorised platform operators</p>
        </div>
        <p className="mt-7 text-center text-xs text-sidebar-foreground/50">Venuza · Platform Operations</p>
      </div>
    </div>
  );
}
