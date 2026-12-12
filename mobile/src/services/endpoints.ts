import type { PhoneInput, RemoteSettings, SessionPayload, User } from "@/types";
import { request } from "./api";

const post = <T>(url: string, data: unknown) => request<T>({ method: "POST", url, data });

export const authApi = {
  register: (b: { fullName: string; email?: string; countryCode?: string; mobileNumber?: string; password: string; language: string }) =>
    post<SessionPayload>("/auth/register", b),
  login: (b: { identifier: string; password: string; defaultCountry?: string }) => post<SessionPayload>("/auth/login", b),
  google: (b: { idToken: string; language: string }) => post<SessionPayload>("/auth/google", b),
  logout: (refreshToken: string) => post<{ loggedOut: boolean }>("/auth/logout", { refreshToken }),
  forgotPassword: (email: string) => post<{ sent: boolean }>("/auth/forgot-password", { email }),
  resetPassword: (b: { token: string; newPassword: string }) => post<{ reset: boolean }>("/auth/reset-password", b),
};

export const userApi = {
  me: () => request<{ user: User; settings: RemoteSettings | null }>({ method: "GET", url: "/users/me" }),
  updateMe: (b: { fullName?: string; email?: string | null }) => request<User>({ method: "PATCH", url: "/users/me", data: b }),
  updateSettings: (b: Partial<RemoteSettings>) => request<RemoteSettings>({ method: "PATCH", url: "/users/settings", data: b }),
};
