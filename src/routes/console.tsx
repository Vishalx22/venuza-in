import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ShieldCheck } from "lucide-react";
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
    <div className="flex min-h-screen items-center justify-center bg-zinc-950 p-4 text-zinc-100">
      <div className="w-full max-w-sm rounded-xl border border-zinc-800 bg-zinc-900 p-8 shadow-2xl">
        <div className="mb-6 flex items-center gap-2">
          <ShieldCheck className="h-6 w-6 text-amber-400" />
          <div>
            <h1 className="font-display text-xl font-semibold">Venuza Console</h1>
            <p className="text-xs text-zinc-400">Platform operators only</p>
          </div>
        </div>
        {user && !loading && !isSuperadmin ? (
          <div className="space-y-4 text-sm text-zinc-300">
            <p>You are signed in with an account that cannot access the console.</p>
            <Button className="w-full" onClick={() => void signOut()}>Sign out</Button>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="console-email">Username (email)</Label>
              <Input id="console-email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} className="border-zinc-700 bg-zinc-950" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="console-password">Password</Label>
              <Input id="console-password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className="border-zinc-700 bg-zinc-950" />
            </div>
            <Button type="submit" disabled={submitting} className="w-full bg-amber-500 text-zinc-950 hover:bg-amber-400">
              {submitting ? "Verifying..." : "Enter console"}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
