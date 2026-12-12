import axios, { AxiosError, type AxiosRequestConfig } from "axios";
import { getApiBaseUrl } from "@/constants";
import type { Tokens } from "@/types";
import { tokenStorage } from "./tokenStorage";

export class ApiError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status?: number,
  ) {
    super(message);
  }
  get isNetwork() {
    return this.code === "NETWORK";
  }
}

interface Envelope<T> {
  success: boolean;
  data: T;
  error?: { code: string; message: string };
}
type RetriableConfig = AxiosRequestConfig & { _retried?: boolean };

const http = axios.create({ baseURL: getApiBaseUrl(), timeout: 15_000 });

let onSessionExpired: (() => void) | null = null;
export const setSessionExpiredHandler = (fn: () => void) => {
  onSessionExpired = fn;
};

http.interceptors.request.use((config) => {
  const access = tokenStorage.get()?.accessToken;
  if (access && !config.headers.Authorization) config.headers.Authorization = `Bearer ${access}`;
  return config;
});

let refreshing: Promise<Tokens> | null = null;
/** Single-flight refresh so parallel 401s share one rotation (the old token is single-use). */
function refreshTokens(): Promise<Tokens> {
  refreshing ??= (async () => {
    const current = tokenStorage.get();
    if (!current) throw new ApiError("SESSION_EXPIRED", "No session");
    const res = await axios.post<Envelope<Tokens>>(`${getApiBaseUrl()}/auth/refresh`, { refreshToken: current.refreshToken }, { timeout: 15_000 });
    await tokenStorage.save(res.data.data);
    return res.data.data;
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

http.interceptors.response.use(
  (r) => r,
  async (error: AxiosError<Envelope<unknown>>) => {
    const config = error.config as RetriableConfig | undefined;
    const code = error.response?.data?.error?.code;

    const isAuthRoute = config?.url?.startsWith("/auth/");
    if (error.response?.status === 401 && config && !config._retried && !isAuthRoute && tokenStorage.get()) {
      config._retried = true;
      try {
        const tokens = await refreshTokens();
        config.headers = { ...config.headers, Authorization: `Bearer ${tokens.accessToken}` } as never;
        return await http.request(config);
      } catch (e) {
        // Only a definitive rejection ends the session; network blips keep it.
        if (!(axios.isAxiosError(e) && !e.response)) {
          await tokenStorage.clear();
          onSessionExpired?.();
        }
        throw toApiError(e);
      }
    }
    throw toApiError(error, code);
  },
);

function toApiError(e: unknown, knownCode?: string): ApiError {
  if (e instanceof ApiError) return e;
  if (axios.isAxiosError<Envelope<unknown>>(e)) {
    if (!e.response) return new ApiError("NETWORK", "Network error");
    const err = e.response.data?.error;
    return new ApiError(knownCode ?? err?.code ?? "UNKNOWN", err?.message ?? "Request failed", e.response.status);
  }
  return new ApiError("UNKNOWN", "Unexpected error");
}

export async function request<T>(config: AxiosRequestConfig): Promise<T> {
  const res = await http.request<Envelope<T>>(config);
  return res.data.data;
}
