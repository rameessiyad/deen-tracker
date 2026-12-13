import { create } from "zustand";
import { ApiError, setSessionExpiredHandler } from "@/services/api";
import { authApi, userApi } from "@/services/endpoints";
import { tokenStorage } from "@/services/tokenStorage";
import type { SessionPayload, User } from "@/types";
import { cancelAllNotifications } from "@/features/notifications/scheduler";
import { usePrayerStore } from "./prayerStore";
import { usePrefsStore } from "./prefsStore";

/** Another account must never receive this user's prayer alerts or reminders. */
const clearUserData = () => {
  void cancelAllNotifications();
  usePrayerStore.getState().reset();
};

export type AuthStatus = "loading" | "authenticated" | "unauthenticated" | "offline";

interface AuthState {
  status: AuthStatus;
  user: User | null;
  bootstrap: () => Promise<void>;
  signIn: (s: SessionPayload) => Promise<void>;
  setUser: (u: User) => void;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  status: "loading",
  user: null,

  bootstrap: async () => {
    set({ status: "loading" });
    const tokens = await tokenStorage.load();
    if (!tokens) return set({ status: "unauthenticated", user: null });
    try {
      const me = await userApi.me(); // interceptor refreshes an expired access token transparently
      usePrefsStore.getState().applyRemote(me.settings);
      set({ status: "authenticated", user: me.user });
    } catch (e) {
      if (e instanceof ApiError && e.isNetwork) return set({ status: "offline" });
      await tokenStorage.clear();
      set({ status: "unauthenticated", user: null });
    }
  },

  signIn: async ({ user, settings, tokens }) => {
    await tokenStorage.save(tokens);
    usePrefsStore.getState().applyRemote(settings);
    set({ status: "authenticated", user });
  },

  setUser: (user) => set({ user }),

  refreshUser: async () => {
    const me = await userApi.me();
    set({ user: me.user });
  },

  logout: async () => {
    const refresh = tokenStorage.get()?.refreshToken;
    // Best effort: revoke server-side, but always clear the device even if offline.
    if (refresh) await authApi.logout(refresh).catch(() => undefined);
    await tokenStorage.clear();
    clearUserData();
    set({ status: "unauthenticated", user: null });
  },
}));

// Refresh token rejected mid-session: drop to the logged-out stack.
setSessionExpiredHandler(() => {
  if (useAuthStore.getState().status === "authenticated") {
    clearUserData();
    useAuthStore.setState({ status: "unauthenticated", user: null });
  }
});
