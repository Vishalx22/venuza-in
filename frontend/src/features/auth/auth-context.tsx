import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { getMyAccountContext } from "@/lib/marketplace.functions";

export interface AccountMembership {
  business_id: string;
  member_role: string;
  status: string;
  businesses: {
    id: string;
    display_name: string;
    verification_status: string;
    status: string;
  } | null;
}

export interface AuthContextValue {
  loading: boolean;
  user: User | null;
  profile: {
    id: string;
    email: string;
    full_name: string;
    phone: string;
    preferred_contact_method: string;
  } | null;
  roles: string[];
  memberships: AccountMembership[];
  isSuperadmin: boolean;
  isOwner: boolean;
  refreshAccount: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<AuthContextValue["profile"]>(null);
  const [roles, setRoles] = useState<string[]>([]);
  const [memberships, setMemberships] = useState<AccountMembership[]>([]);

  const loadAccount = useCallback(async (currentUser: User | null) => {
    if (!currentUser) {
      setUser(null);
      setProfile(null);
      setRoles([]);
      setMemberships([]);
      setLoading(false);
      return;
    }
    setUser(currentUser);
    try {
      const ctx = await getMyAccountContext();
      setProfile(ctx.profile ?? null);
      setRoles(ctx.roles ?? []);
      setMemberships((ctx.memberships as AccountMembership[]) ?? []);
    } catch {
      setProfile(null);
      setRoles([]);
      setMemberships([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshAccount = useCallback(async () => {
    const { data } = await supabase.auth.getUser();
    await loadAccount(data.user ?? null);
  }, [loadAccount]);

  useEffect(() => {
    let active = true;
    supabase.auth.getUser().then(({ data }) => {
      if (active) void loadAccount(data.user ?? null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      if (event === "SIGNED_OUT") {
        setUser(null);
        setProfile(null);
        setRoles([]);
        setMemberships([]);
        setLoading(false);
        void router.invalidate();
        return;
      }
      void loadAccount(session?.user ?? null).then(() => {
        void router.invalidate();
        void queryClient.invalidateQueries();
      });
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [loadAccount, queryClient, router]);

  const signOut = useCallback(async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
    setRoles([]);
    setMemberships([]);
    await router.navigate({ to: "/auth", replace: true });
  }, [queryClient, router]);

  const isSuperadmin = roles.includes("superadmin");
  const isOwner = roles.includes("owner") || memberships.length > 0;

  return (
    <AuthContext.Provider
      value={{
        loading,
        user,
        profile,
        roles,
        memberships,
        isSuperadmin,
        isOwner,
        refreshAccount,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}