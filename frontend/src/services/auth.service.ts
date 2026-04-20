import { request } from "@/lib/apiClient";
import { ApiPath } from "@/constants";
import type { UserRole, AuthUser } from "@/stores/authStore";

export const AuthService = {
  register: (body: {
    email: string;
    password: string;
    name: string;
    role: UserRole;
    phone?: string;
  }) =>
    request<{
      user: AuthUser;
      tokens: { accessToken: string; refreshToken: string };
    }>("POST", ApiPath.auth.register, body),

  login: (body: { email: string; password: string; totp?: string }) =>
    request<
      | { mfaRequired: true; userId: string }
      | {
          mfaRequired: false;
          user: AuthUser;
          tokens: { accessToken: string; refreshToken: string };
        }
    >("POST", ApiPath.auth.login, body),

  me: () => request<AuthUser>("GET", ApiPath.users.me),

  logout: () => request<{ success: boolean }>("POST", ApiPath.auth.logout),

  setup2fa: () =>
    request<{ otpauthUrl: string; qrDataUrl: string }>("POST", ApiPath.auth.twoFaSetup),

  enable2fa: (token: string) =>
    request<{ enabled: boolean }>("POST", ApiPath.auth.twoFaEnable, { token }),

  disable2fa: () => request<{ enabled: boolean }>("POST", ApiPath.auth.twoFaDisable),
};
