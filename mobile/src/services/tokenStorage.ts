import * as SecureStore from "expo-secure-store";
import type { Tokens } from "@/types";

const ACCESS = "deen.access";
const REFRESH = "deen.refresh";

// In-memory copy avoids hitting the keychain on every request. Persistent copies live only in SecureStore.
let memory: Tokens | null = null;

export const tokenStorage = {
  async load(): Promise<Tokens | null> {
    const [accessToken, refreshToken] = await Promise.all([SecureStore.getItemAsync(ACCESS), SecureStore.getItemAsync(REFRESH)]);
    memory = accessToken && refreshToken ? { accessToken, refreshToken } : null;
    return memory;
  },
  async save(tokens: Tokens) {
    memory = tokens;
    await Promise.all([SecureStore.setItemAsync(ACCESS, tokens.accessToken), SecureStore.setItemAsync(REFRESH, tokens.refreshToken)]);
  },
  async clear() {
    memory = null;
    await Promise.all([SecureStore.deleteItemAsync(ACCESS), SecureStore.deleteItemAsync(REFRESH)]);
  },
  get: () => memory,
};
