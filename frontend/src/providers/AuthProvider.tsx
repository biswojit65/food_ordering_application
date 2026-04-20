"use client";
import { useEffect, type ReactNode } from "react";
import { useAuthStore } from "@/stores/authStore";
import { tokenStore } from "@/lib/tokenStore";
import { request } from "@/lib/apiClient";

/**
 * Hydrates the auth store on mount by calling /users/me if a token exists.
 * Runs once per session. Downstream components can rely on `useAuth` afterwards.
 */
export default function AuthProvider({ children }: { children: ReactNode }) {
  const setUser = useAuthStore((s) => s.setUser);
  const setHydrated = useAuthStore((s) => s.setHydrated);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const tok = tokenStore.getAccess();
      if (!tok) {
        setHydrated(true);
        return;
      }
      try {
        const me = await request<{
          id: string;
          email: string;
          name: string;
          phone: string | null;
          role: "customer" | "restaurant_owner" | "delivery_partner" | "admin";
          totpEnabled: boolean;
        }>("GET", "/users/me");
        if (!cancelled) setUser(me);
      } catch {
        tokenStore.clear();
      } finally {
        if (!cancelled) setHydrated(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [setUser, setHydrated]);

  return <>{children}</>;
}
