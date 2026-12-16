export type Gender = "MALE" | "FEMALE";
export type ThemeMode = "SYSTEM" | "LIGHT" | "DARK";

export interface User {
  id: string;
  fullName: string;
  countryCode: string | null;
  mobileNumber: string | null;
  email: string | null;
  authProvider: "PASSWORD" | "GOOGLE";
  isEmailVerified: boolean;
  /** Private profile field; null until the user completes profile setup. */
  gender: Gender | null;
  /** False until a madhab was explicitly chosen. */
  madhabSet: boolean;
  createdAt: string;
}

export interface RemoteSettings {
  language: string;
  theme: ThemeMode;
  timezone: string;
}

export interface Tokens {
  accessToken: string;
  refreshToken: string;
}

export interface SessionPayload {
  user: User;
  settings: RemoteSettings | null;
  tokens: Tokens;
}

export interface PhoneInput {
  countryCode: string;
  mobileNumber: string;
}
