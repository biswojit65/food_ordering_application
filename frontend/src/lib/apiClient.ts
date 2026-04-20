import axios, { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from "axios";
import { env } from "@/lib/env";
import { tokenStore } from "@/lib/tokenStore";
import { ApiErrorCode, ApiPath, HeaderName } from "@/constants";

/**
 * Typed API envelope the backend returns.
 * ok=true  → data contains payload
 * ok=false → error.{code,message,details}
 */
export interface ApiSuccess<T> {
  ok: true;
  data: T;
  meta?: Record<string, unknown>;
  requestId?: string;
}
export interface ApiFailure {
  ok: false;
  error: { code: string; message: string; details?: unknown };
  requestId?: string;
}
export type ApiEnvelope<T> = ApiSuccess<T> | ApiFailure;

export class ApiError extends Error {
  constructor(
    public code: string,
    public status: number,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

let refreshInFlight: Promise<string | null> | null = null;

async function refreshTokens(): Promise<string | null> {
  if (refreshInFlight) return refreshInFlight;
  const refresh = tokenStore.getRefresh();
  if (!refresh) return null;
  refreshInFlight = axios
    .post<ApiEnvelope<{ accessToken: string; refreshToken: string }>>(
      `${env.apiUrl}${ApiPath.auth.refresh}`,
      { refreshToken: refresh },
    )
    .then((res) => {
      if (!res.data.ok) throw new Error(res.data.error.message);
      tokenStore.set(res.data.data.accessToken, res.data.data.refreshToken);
      return res.data.data.accessToken;
    })
    .catch(() => {
      tokenStore.clear();
      return null;
    })
    .finally(() => {
      refreshInFlight = null;
    });
  return refreshInFlight;
}

export const api: AxiosInstance = axios.create({
  baseURL: env.apiUrl,
  timeout: 15_000,
});

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const tok = tokenStore.getAccess();
  if (tok) config.headers.set(HeaderName.Authorization, `Bearer ${tok}`);
  return config;
});

api.interceptors.response.use(
  (r) => r,
  async (err: AxiosError<ApiFailure>) => {
    const original = err.config as InternalAxiosRequestConfig & { _retried?: boolean };
    if (err.response?.status === 401 && !original?._retried && tokenStore.getRefresh()) {
      original._retried = true;
      const fresh = await refreshTokens();
      if (fresh) {
        original.headers = original.headers ?? {};
        (original.headers as Record<string, string>)[HeaderName.Authorization] = `Bearer ${fresh}`;
        return api.request(original);
      }
    }
    return Promise.reject(err);
  },
);

/** Unwrap an envelope into data or throw a typed ApiError. */
export async function request<T>(
  method: "GET" | "POST" | "PATCH" | "DELETE",
  url: string,
  body?: unknown,
  opts?: { idempotencyKey?: string },
): Promise<T> {
  try {
    const res = await api.request<ApiEnvelope<T>>({
      method,
      url,
      data: body,
      headers: opts?.idempotencyKey ? { [HeaderName.IdempotencyKey]: opts.idempotencyKey } : undefined,
    });
    if (!res.data.ok) {
      throw new ApiError(res.data.error.code, res.status, res.data.error.message, res.data.error.details);
    }
    return res.data.data;
  } catch (e) {
    if (e instanceof ApiError) throw e;
    const ax = e as AxiosError<ApiFailure>;
    if (ax.response?.data?.error) {
      throw new ApiError(
        ax.response.data.error.code,
        ax.response.status ?? 500,
        ax.response.data.error.message,
        ax.response.data.error.details,
      );
    }
    throw new ApiError(ApiErrorCode.Network, 0, ax.message || "Network error");
  }
}
