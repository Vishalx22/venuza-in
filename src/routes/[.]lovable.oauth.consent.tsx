import { createFileRoute, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

export const Route = createFileRoute("/.lovable/oauth/consent")({
  ssr: false,
  validateSearch: (s: Record<string, unknown>) => ({ authorization_id: typeof s["authorization_id"] === "string" ? s["authorization_id"] : "" }),
  beforeLoad: async ({ search, location }) => {
    if (!search.authorization_id) throw new Error("Missing authorization request. Start the connection again from your assistant.");
    const { data, error } = await supabase.auth.getSession();
    if (error) throw new Error("Could not check your account. Please try again.");
    if (!data.session) throw redirect({ to: "/auth", search: { redirect: location.pathname + location.searchStr + location.hash } });
  },
  loader: async ({ location }) => {
    const id = new URLSearchParams(location.searchStr).get("authorization_id")!;
    const { data, error } = await supabase.auth.oauth.getAuthorizationDetails(id);
    if (error) throw new Error("This connection request may have expired or is invalid. Start a new connection from your assistant.");
    if (data && "redirect_url" in data) throw redirect({ href: data.redirect_url });
    const { data: account } = await supabase.auth.getUser();
    if (!data) throw new Error("No connection details were returned. Please start again.");
    return { details: data, email: account.user?.email ?? "Your account" };
  },
  head: () => ({ meta: [{ title: "Connect an assistant — Venuza In" }, { name: "description", content: "Review an assistant connection to your Venuza account." }, { name: "robots", content: "noindex, nofollow" }, { property: "og:title", content: "Connect an assistant — Venuza In" }, { property: "og:description", content: "Review access to your Venuza account." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: ConsentPage,
  pendingComponent: () => <main className="p-8">Loading connection request…</main>,
  errorComponent: ({ error }) => <main className="mx-auto max-w-lg p-8"><h1 className="text-xl font-semibold">Unable to connect</h1><p role="alert" className="mt-3">{error instanceof Error ? error.message : "Please start a new connection from your assistant."}</p></main>,
  notFoundComponent: () => <main className="p-8">Connection request not found.</main>,
});

function ConsentPage() {
  const { details, email } = Route.useLoaderData();
  const { authorization_id } = Route.useSearch();
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const clientName = details.client.name || "Your assistant";
  async function decide(approve: boolean) {
    setBusy(true); setFailure("");
    try {
      const { data, error } = approve
        ? await supabase.auth.oauth.approveAuthorization(authorization_id)
        : await supabase.auth.oauth.denyAuthorization(authorization_id);
      if (error) throw new Error(approve ? "Approval failed. Please try again." : "Cancellation failed. Please try again.");
      if (!data?.redirect_url) throw new Error("No return address was received. Please start a new connection.");
      window.location.assign(data.redirect_url);
    } catch (error) {
      setFailure(error instanceof Error ? error.message : "Could not complete this connection. Please try again.");
      setBusy(false);
    }
  }
  return <main className="mx-auto max-w-lg px-4 py-16"><Card><CardHeader><CardTitle>Connect {clientName} to Venuza In</CardTitle></CardHeader><CardContent className="space-y-5">
    <p className="text-sm text-muted-foreground">Signed in as {email}</p>
    <p>This lets {clientName} use this app as you.</p>
    <p className="break-all text-sm text-muted-foreground">Client return address: {details.redirect_uri}</p>
    <div><h2 className="font-medium">Enabled capabilities</h2><p className="mt-2 text-sm">Search published venues and read enquiries you have permission to see. This does not bypass Venuza's account or business permissions.</p></div>
    <div><h2 className="font-medium">Identity information requested</h2><ul className="mt-2 space-y-1 text-sm">{details.scope.split(" ").filter(Boolean).map((scope) => <li key={scope}>{scope === "openid" ? "Identify your account" : scope === "email" ? "Share your email address" : scope === "profile" ? "Share your basic profile" : `Additional permission requested: ${scope}`}</li>)}</ul></div>
    {failure && <p role="alert" className="text-destructive">{failure}</p>}
    <div className="flex gap-3"><Button disabled={busy} onClick={() => void decide(true)}>{busy ? "Please wait…" : "Approve connection"}</Button><Button variant="outline" disabled={busy} onClick={() => void decide(false)}>Cancel connection</Button></div>
  </CardContent></Card></main>;
}
