import { StorageKey } from "@/constants";

/**
 * Minimal token persistence. Access token lives in memory + localStorage so
 * the app can rehydrate on SSR → client handoff. Refresh token sits alongside.
 *
 * In a higher-security deployment, move refresh to an httpOnly cookie. Kept
 * local here so `docker compose up` works without fiddling with cross-origin
 * cookies.
 */

function isBrowser() {
  return typeof window !== "undefined";
}

export const tokenStore = {
  getAccess(): string | null {
    if (!isBrowser()) return null;
    return localStorage.getItem(StorageKey.AccessToken);
  },
  getRefresh(): string | null {
    if (!isBrowser()) return null;
    return localStorage.getItem(StorageKey.RefreshToken);
  },
  set(access: string, refresh: string) {
    if (!isBrowser()) return;
    localStorage.setItem(StorageKey.AccessToken, access);
    localStorage.setItem(StorageKey.RefreshToken, refresh);
  },
  setAccess(access: string) {
    if (!isBrowser()) return;
    localStorage.setItem(StorageKey.AccessToken, access);
  },
  clear() {
    if (!isBrowser()) return;
    localStorage.removeItem(StorageKey.AccessToken);
    localStorage.removeItem(StorageKey.RefreshToken);
  },
};
