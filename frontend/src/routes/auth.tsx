import { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { heroCourtyard } from "@/lib/venue-images";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { z } from "zod";
import { toast } from "sonner";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { oauthReturnPath } from "@/lib/oauth-return-path";
import { useAuth } from "@/features/auth/auth-context";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const authSearchSchema = z.object({
  mode: z.enum(["signin", "signup", "forgot"]).optional(),
  redirect: z.string().optional(),
});

export const Route = createFileRoute("/auth")({
  validateSearch: authSearchSchema,
  head: () => ({
    meta: [
      { title: "Sign In — Venuza" },
      { name: "description", content: "Sign in to Venuza Customer Marketplace, Venue Owner Portal." },
      { property: "og:title", content: "Sign In — Venuza" },
      { property: "og:description", content: "Access your Venuza event enquiries or venue business portal." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const { user, loading, isSuperadmin, isOwner, refreshAccount } = useAuth();

  const [tab, setTab] = useState<"signin" | "signup" | "forgot">(search.mode ?? "signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmationSent, setConfirmationSent] = useState(false);

  useEffect(() => {
    if (loading || !user) return;
    const safeTarget = search.redirect ? oauthReturnPath(search.redirect) : null;
    if (safeTarget && safeTarget !== "/auth") {
      void navigate({ to: safeTarget, replace: true });
      return;
    }
    if (isSuperadmin) {
      void navigate({ to: "/admin", replace: true });
    } else if (isOwner) {
      void navigate({ to: "/owner", replace: true });
    } else {
      void navigate({ to: "/account", replace: true });
    }
  }, [loading, user, isSuperadmin, isOwner, search.redirect, navigate]);

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      await refreshAccount();
      toast.success("Signed in successfully");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSignUp(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) {
      toast.error("Password must be at least 8 characters.");
      return;
    }
    setSubmitting(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: new URL(oauthReturnPath(search.redirect), window.location.origin).href,
          data: { full_name: fullName.trim(), phone: phone.trim() },
        },
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      if (!data.session) {
        setConfirmationSent(true);
        toast.success("Account created. Please check your email to confirm your address.");
      } else {
        await refreshAccount();
        toast.success("Welcome to Venuza!");
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleForgotPassword(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("Password reset link sent. Check your inbox.");
      setTab("signin");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSocial(provider: "google" | "lovable") {
    const result = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri: new URL(`/auth?redirect=${encodeURIComponent(oauthReturnPath(search.redirect))}`, window.location.origin).href,
    });
    if (result.error) {
      toast.error(result.error.message || "Social sign-in failed");
      return;
    }
    if (result.redirected) return;
    await refreshAccount();
  }

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-10 sm:px-6 lg:grid-cols-2 lg:gap-20 lg:py-16">
        <div className="hidden lg:block"><p className="eyebrow">Your next occasion starts here</p><h1 className="section-title mt-5 text-5xl">Beautiful spaces.<br /><span className="italic text-primary">Better connections.</span></h1><p className="mt-5 max-w-md text-sm leading-7 text-muted-foreground">Keep your favourite venues, event enquiries, and business conversations together. One account, endless possibilities.</p><div className="relative mt-8 aspect-[4/3] overflow-hidden rounded-3xl"><img src={heroCourtyard} alt="A warmly lit Pune venue courtyard" width={1536} height={896} fetchPriority="high" className="h-full w-full object-cover" /><div className="hero-scrim absolute inset-0" /><p className="absolute bottom-6 left-6 flex items-center gap-2 text-xs font-medium text-hero-foreground"><ShieldCheck className="h-4 w-4" />Verified venues. Direct enquiries.</p></div></div>
        <Card className="mx-auto w-full max-w-md border-border/70 shadow-sm">
          <CardHeader className="space-y-2 p-7 pb-4">
            <CardTitle className="font-display text-3xl tracking-tight">Welcome to Venuza</CardTitle>
            <CardDescription>
              Sign in to manage venue enquiries or run your business portal.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6 p-7 pt-0">
            {confirmationSent ? (
              <div className="rounded-lg border border-border bg-secondary/50 p-4 text-sm">
                <p className="font-medium text-foreground">Check your email to confirm</p>
                <p className="mt-1 text-muted-foreground">
                  We sent a verification link to <strong>{email}</strong>. Open the link to activate your account and sign in.
                </p>
                <Button variant="outline" size="sm" className="mt-3" onClick={() => setConfirmationSent(false)}>
                  Back to sign in
                </Button>
              </div>
            ) : (
              <>
                <Tabs value={tab} onValueChange={(v) => setTab(v as "signin" | "signup" | "forgot")}>
                  <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="signin">Sign In</TabsTrigger>
                    <TabsTrigger value="signup">Create Account</TabsTrigger>
                    <TabsTrigger value="forgot">Reset</TabsTrigger>
                  </TabsList>

                  <TabsContent value="signin" className="mt-4 space-y-4">
                    <form onSubmit={handleSignIn} className="space-y-3.5">
                      <div className="space-y-1.5">
                        <Label htmlFor="signin-email">Email</Label>
                        <Input
                          id="signin-email"
                          type="email"
                          required
                          autoComplete="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@venuza.in"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="signin-password">Password</Label>
                        <Input
                          id="signin-password"
                          type="password"
                          required
                          autoComplete="current-password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Enter your password"
                        />
                      </div>
                      <Button type="submit" className="w-full" disabled={submitting}>
                        {submitting ? "Signing in..." : "Sign in"}
                      </Button>
                    </form>
                  </TabsContent>

                  <TabsContent value="signup" className="mt-4 space-y-4">
                    <form onSubmit={handleSignUp} className="space-y-3.5">
                      <div className="space-y-1.5">
                        <Label htmlFor="signup-name">Full Name</Label>
                        <Input
                          id="signup-name"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Ananya Deshpande"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="signup-phone">Phone Number</Label>
                        <Input
                          id="signup-phone"
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="+91 98220 00000"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="signup-email">Email</Label>
                        <Input
                          id="signup-email"
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@example.com"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="signup-password">Password (min 8 characters)</Label>
                        <Input
                          id="signup-password"
                          type="password"
                          required
                          minLength={8}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                        />
                      </div>
                      <Button type="submit" className="w-full" disabled={submitting}>
                        {submitting ? "Creating account..." : "Create Account"}
                      </Button>
                    </form>
                  </TabsContent>

                  <TabsContent value="forgot" className="mt-4 space-y-4">
                    <form onSubmit={handleForgotPassword} className="space-y-3.5">
                      <div className="space-y-1.5">
                        <Label htmlFor="forgot-email">Account Email</Label>
                        <Input
                          id="forgot-email"
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@venuza.in"
                        />
                      </div>
                      <Button type="submit" className="w-full" disabled={submitting}>
                        {submitting ? "Sending link..." : "Send password reset email"}
                      </Button>
                    </form>
                  </TabsContent>
                </Tabs>

                {tab !== "forgot" && (
                  <div className="space-y-2.5 pt-2">
                    <div className="relative flex items-center justify-center text-xs text-muted-foreground">
                      <span className="w-full border-t border-border" />
                      <span className="bg-card px-2 uppercase">Or continue with</span>
                      <span className="w-full border-t border-border" />
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full justify-center gap-2.5 border-google-border bg-google-background px-3 font-medium text-google-foreground hover:bg-google-background/90"
                      onClick={() => void handleSocial("google")}
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="h-[18px] w-[18px]" aria-hidden="true">
                        <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
                        <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
                        <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
                        <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
                      </svg>
                      Continue with Google
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full justify-center gap-2.5"
                      onClick={() => void handleSocial("lovable")}
                    >
                      <LovableMark className="h-[18px] w-[18px]" />
                      Continue with Lovable
                    </Button>
                  </div>
                )}
              </>
            )}
            <p className="text-center text-xs text-muted-foreground">
              Browsing venues? <Link to="/venues" className="underline hover:text-foreground">Explore the marketplace</Link> without signing in.
            </p>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}