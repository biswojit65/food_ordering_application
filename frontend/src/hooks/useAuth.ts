"use client";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { AuthService } from "@/services/auth.service";
import { useAuthStore } from "@/stores/authStore";
import { tokenStore } from "@/lib/tokenStore";
import { ApiError } from "@/lib/apiClient";
import { ApiErrorCode, Route, roleHome } from "@/constants";

export function useAuth() {
  const user = useAuthStore((s) => s.user);
  const hydrated = useAuthStore((s) => s.hydrated);
  const setUser = useAuthStore((s) => s.setUser);

  return {
    user,
    hydrated,
    setUser,
    isAuthenticated: !!user,
  };
}

export function useLogin() {
  const router = useRouter();
  const setUser = useAuthStore((s) => s.setUser);

  return useMutation({
    mutationFn: AuthService.login,
    onSuccess: (res) => {
      if (res.mfaRequired) {
        toast.info("Enter your 2FA code to finish signing in");
        return;
      }
      tokenStore.set(res.tokens.accessToken, res.tokens.refreshToken);
      setUser(res.user);
      toast.success(`Welcome back, ${res.user.name.split(" ")[0]}`);
      router.replace(roleHome[res.user.role] ?? Route.home);
    },
    onError: (e: ApiError) => {
      if (e.code === ApiErrorCode.RateLimited) {
        toast.error("Too many attempts. Try again in a moment.");
      } else {
        toast.error(e.message);
      }
    },
  });
}

export function useRegister() {
  const router = useRouter();
  const setUser = useAuthStore((s) => s.setUser);

  return useMutation({
    mutationFn: AuthService.register,
    onSuccess: (res) => {
      tokenStore.set(res.tokens.accessToken, res.tokens.refreshToken);
      setUser(res.user);
      toast.success("Account created");
      router.replace(roleHome[res.user.role] ?? Route.home);
    },
    onError: (e: ApiError) => toast.error(e.message),
  });
}

export function useLogout() {
  const router = useRouter();
  const clear = useAuthStore((s) => s.clear);
  return useMutation({
    mutationFn: () => AuthService.logout().catch(() => ({ success: true })),
    onSettled: () => {
      clear();
      router.replace(Route.home);
    },
  });
}
