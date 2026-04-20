import { create } from "zustand";
import { tokenStore } from "@/lib/tokenStore";

export type UserRole = "customer" | "restaurant_owner" | "delivery_partner" | "admin";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  role: UserRole;
  totpEnabled?: boolean;
}

interface AuthState {
  user: AuthUser | null;
  hydrated: boolean;
  setUser: (u: AuthUser | null) => void;
  setTokens: (access: string, refresh: string) => void;
  clear: () => void;
  setHydrated: (v: boolean) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  hydrated: false,
  setUser: (u) => set({ user: u }),
  setTokens: (access, refresh) => tokenStore.set(access, refresh),
  clear: () => {
    tokenStore.clear();
    set({ user: null });
  },
  setHydrated: (v) => set({ hydrated: v }),
}));
