import { useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight, Eye, EyeOff, LoaderCircle, ShieldCheck } from "lucide-react";
import { heroCourtyard } from "@/lib/venue-images";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { z } from "zod";
import { toast } from "sonner";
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
      {
        name: "description",
        content: "Sign in to Venuza Customer Marketplace, Venue Owner Portal.",
      },
      { property: "og:title", content: "Sign In — Venuza" },
      {
        property: "og:description",
        content: "Access your Venuza event enquiries or venue business portal.",
      },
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
  const [showPassword, setShowPassword] = useState(false);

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

  async function handleSocial(provider: "google") {
    const result = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri: new URL(
        `/auth?redirect=${encodeURIComponent(oauthReturnPath(search.redirect))}`,
        window.location.origin,
      ).href,
    });
    if (result.error) {
      toast.error(result.error.message || "Social sign-in failed");
      return;
    }
    if (result.redirected) return;
    await refreshAccount();
  }

  return (
    <div className="min-h-screen bg-secondary/30">
      <SiteHeader />
      <main className="mx-auto grid min-h-[calc(100vh-5rem)] max-w-7xl items-center gap-8 px-4 py-6 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14 lg:px-8 lg:py-10">
        <section
          className="relative hidden min-h-[660px] overflow-hidden rounded-[1.75rem] bg-primary lg:block"
          aria-label="Discover venues with Venuza"
        >
          <img
            src={heroCourtyard}
            alt="An elegant outdoor venue courtyard at dusk"
            width={1536}
            height={896}
            fetchPriority="high"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#171b17]/90 via-[#171b17]/20 to-[#171b17]/10" />
          <div className="relative flex min-h-[660px] flex-col justify-between p-10 xl:p-14">
            <div className="max-w-md">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/75">
                A more considered way to plan
              </p>
              <h1 className="mt-5 font-editorial text-5xl leading-[1.08] tracking-tight text-white xl:text-6xl">
                Find a place
                <br />
                for what matters.
              </h1>
              <p className="mt-5 max-w-sm text-sm leading-7 text-white/80">
                Explore distinctive venues around Pune and PCMC, then connect directly with the
                people who know them best.
              </p>
            </div>
            <div className="flex items-center justify-between gap-5 border-t border-white/25 pt-5 text-sm text-white/90">
              <span className="flex items-center gap-2.5">
                <ShieldCheck className="h-4 w-4" />
                Thoughtful spaces. Direct conversations.
              </span>
              <span className="font-editorial text-xl">Pune &amp; PCMC</span>
            </div>
          </div>
        </section>

        <section className="flex w-full justify-center py-4 sm:py-8 lg:py-0">
          <Card className="w-full max-w-[470px] border-border/70 bg-card shadow-[0_24px_70px_-38px_rgba(33,38,31,0.28)]">
            <CardHeader className="space-y-2 px-6 pb-5 pt-7 sm:px-9 sm:pt-9">
              <p className="eyebrow">Your Venuza account</p>
              <CardTitle className="font-editorial text-[2.1rem] font-medium tracking-tight sm:text-4xl">
                {tab === "signin"
                  ? "Welcome back."
                  : tab === "signup"
                    ? "Make yourself at home."
                    : "Let’s get you back in."}
              </CardTitle>
              <CardDescription className="max-w-sm text-sm leading-6">
                {tab === "signin"
                  ? "Sign in to pick up where you left off."
                  : tab === "signup"
                    ? "Create an account to save venues and keep your enquiries together."
                    : "Enter your account email and we’ll send you a password reset link."}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5 px-6 pb-7 sm:px-9 sm:pb-9">
              {confirmationSent ? (
                <div className="rounded-xl border border-border bg-secondary/50 p-5 text-sm">
                  <p className="font-medium text-foreground">Check your inbox</p>
                  <p className="mt-2 leading-6 text-muted-foreground">
                    We sent a verification link to <strong>{email}</strong>. Open the link to
                    activate your account and sign in.
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-5"
                    onClick={() => {
                      setConfirmationSent(false);
                      setTab("signin");
                    }}
                  >
                    Back to sign in
                  </Button>
                </div>
              ) : (
                <>
                  {tab !== "forgot" && (
                    <Tabs value={tab} onValueChange={(v) => setTab(v as "signin" | "signup")}>
                      <TabsList className="grid h-11 w-full grid-cols-2 rounded-xl bg-secondary/80 p-1">
                        <TabsTrigger value="signin">Sign In</TabsTrigger>
                        <TabsTrigger value="signup">Create account</TabsTrigger>
                      </TabsList>

                      <TabsContent value="signin" className="mt-5 space-y-4">
                        <form onSubmit={handleSignIn} className="space-y-4">
                          <div className="space-y-2">
                            <Label htmlFor="signin-email">Email</Label>
                            <Input
                              id="signin-email"
                              type="email"
                              required
                              autoComplete="email"
                              className="h-11 bg-background"
                              value={email}
                              onChange={(e) => setEmail(e.target.value)}
                              placeholder="name@example.com"
                            />
                          </div>
                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-3">
                              <Label htmlFor="signin-password">Password</Label>
                              <button
                                type="button"
                                className="text-xs font-medium text-primary underline-offset-4 hover:underline"
                                onClick={() => setTab("forgot")}
                              >
                                Forgot password?
                              </button>
                            </div>
                            <div className="relative">
                              <Input
                                id="signin-password"
                                type={showPassword ? "text" : "password"}
                                required
                                autoComplete="current-password"
                                className="h-11 bg-background pr-11"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="Enter your password"
                              />
                              <button
                                type="button"
                                className="absolute inset-y-0 right-0 inline-flex w-11 items-center justify-center text-muted-foreground transition-colors hover:text-foreground"
                                onClick={() => setShowPassword((visible) => !visible)}
                                aria-label={showPassword ? "Hide password" : "Show password"}
                                aria-pressed={showPassword}
                              >
                                {showPassword ? (
                                  <EyeOff className="h-4 w-4" />
                                ) : (
                                  <Eye className="h-4 w-4" />
                                )}
                              </button>
                            </div>
                          </div>
                          <Button
                            type="submit"
                            className="mt-1 h-11 w-full justify-between px-4"
                            disabled={submitting}
                          >
                            <span>{submitting ? "Signing in..." : "Sign in"}</span>
                            {submitting ? (
                              <LoaderCircle className="h-4 w-4 animate-spin" />
                            ) : (
                              <ArrowRight className="h-4 w-4" />
                            )}
                          </Button>
                        </form>
                      </TabsContent>

                      <TabsContent value="signup" className="mt-5 space-y-4">
                        <form onSubmit={handleSignUp} className="space-y-3.5">
                          <div className="space-y-2">
                            <Label htmlFor="signup-name">Full Name</Label>
                            <Input
                              id="signup-name"
                              required
                              autoComplete="name"
                              className="h-11 bg-background"
                              value={fullName}
                              onChange={(e) => setFullName(e.target.value)}
                              placeholder="Your full name"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="signup-phone">Phone Number</Label>
                            <Input
                              id="signup-phone"
                              required
                              type="tel"
                              autoComplete="tel"
                              className="h-11 bg-background"
                              value={phone}
                              onChange={(e) => setPhone(e.target.value)}
                              placeholder="+91"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="signup-email">Email</Label>
                            <Input
                              id="signup-email"
                              type="email"
                              required
                              autoComplete="email"
                              className="h-11 bg-background"
                              value={email}
                              onChange={(e) => setEmail(e.target.value)}
                              placeholder="name@example.com"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="signup-password">Password</Label>
                            <div className="relative">
                              <Input
                                id="signup-password"
                                type={showPassword ? "text" : "password"}
                                required
                                minLength={8}
                                autoComplete="new-password"
                                className="h-11 bg-background pr-11"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                aria-describedby="signup-password-hint"
                              />
                              <button
                                type="button"
                                className="absolute inset-y-0 right-0 inline-flex w-11 items-center justify-center text-muted-foreground transition-colors hover:text-foreground"
                                onClick={() => setShowPassword((visible) => !visible)}
                                aria-label={showPassword ? "Hide password" : "Show password"}
                                aria-pressed={showPassword}
                              >
                                {showPassword ? (
                                  <EyeOff className="h-4 w-4" />
                                ) : (
                                  <Eye className="h-4 w-4" />
                                )}
                              </button>
                            </div>
                            <p id="signup-password-hint" className="text-xs text-muted-foreground">
                              Use at least 8 characters.
                            </p>
                          </div>
                          <Button
                            type="submit"
                            className="h-11 w-full justify-between px-4"
                            disabled={submitting}
                          >
                            <span>{submitting ? "Creating account..." : "Create account"}</span>
                            {submitting ? (
                              <LoaderCircle className="h-4 w-4 animate-spin" />
                            ) : (
                              <ArrowRight className="h-4 w-4" />
                            )}
                          </Button>
                        </form>
                      </TabsContent>
                    </Tabs>
                  )}

                  {tab !== "forgot" && (
                    <div className="space-y-3 pt-1">
                      <div className="relative flex items-center justify-center text-xs text-muted-foreground">
                        <span className="w-full border-t border-border" />
                        <span className="shrink-0 bg-card px-3">Or continue with</span>
                        <span className="w-full border-t border-border" />
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        className="h-11 w-full justify-center gap-2.5 border-border bg-background font-medium"
                        onClick={() => void handleSocial("google")}
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          viewBox="0 0 24 24"
                          className="h-[18px] w-[18px]"
                          aria-hidden="true"
                        >
                          <path
                            fill="#4285F4"
                            d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                          />
                          <path
                            fill="#34A853"
                            d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                          />
                          <path
                            fill="#FBBC05"
                            d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                          />
                          <path
                            fill="#EA4335"
                            d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                          />
                        </svg>
                        Continue with Google
                      </Button>
                    </div>
                  )}
                </>
              )}
              {tab === "forgot" && !confirmationSent && (
                <form onSubmit={handleForgotPassword} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="forgot-email">Account email</Label>
                    <Input
                      id="forgot-email"
                      type="email"
                      required
                      autoComplete="email"
                      className="h-11 bg-background"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                    />
                  </div>
                  <Button
                    type="submit"
                    className="h-11 w-full justify-between px-4"
                    disabled={submitting}
                  >
                    <span>{submitting ? "Sending link..." : "Send reset link"}</span>
                    {submitting ? (
                      <LoaderCircle className="h-4 w-4 animate-spin" />
                    ) : (
                      <ArrowRight className="h-4 w-4" />
                    )}
                  </Button>
                  <button
                    type="button"
                    className="w-full text-center text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                    onClick={() => setTab("signin")}
                  >
                    Back to sign in
                  </button>
                </form>
              )}
              <div className="border-t border-border pt-4 text-center">
                <p className="text-xs leading-5 text-muted-foreground">
                  {tab === "forgot" ? "Need a place to celebrate?" : "Just looking around?"}{" "}
                  <Link
                    to="/venues"
                    className="font-medium text-primary underline-offset-4 hover:underline"
                  >
                    Explore the marketplace <ArrowUpRight className="inline h-3 w-3" />
                  </Link>
                </p>
              </div>
            </CardContent>
          </Card>
        </section>
      </main>
    </div>
  );
}
