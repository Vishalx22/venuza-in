import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) {
      if (location.pathname.startsWith("/admin")) throw redirect({ to: "/console" });
      throw redirect({
        to: "/auth",
        search: { redirect: location.href },
      });
    }
    return { authUser: data.user };
  },
  component: () => <Outlet />,
});