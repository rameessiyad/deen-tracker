import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { locationApi, prayerApi } from "@/services/endpoints";
import type { PrayerDay, PrayerSettings, UserLocation } from "@/types/prayer";
import { addDays } from "@/utils/date";
import { dateKeyIn } from "@/utils/zoned";

const KEY = "deen.prayer.cache.v1";
export const RANGE_DAYS = 16;

interface PrayerState {
  /** True once the first load finished (from the network or from the offline cache). */
  ready: boolean;
  loading: boolean;
  error: unknown;
  location: UserLocation | null;
  settings: PrayerSettings | null;
  /** Yesterday .. +14 days in the location's zone: enough to find "current" and "next" across midnight, and to schedule alerts. */
  days: PrayerDay[];
  /** Bumped whenever location/settings/times changed, so the notification scheduler knows to re-run. */
  version: number;
  hydrate: () => Promise<void>;
  load: () => Promise<boolean>;
  reset: () => void;
}

export const usePrayerStore = create<PrayerState>((set, get) => ({
  ready: false,
  loading: false,
  error: undefined,
  location: null,
  settings: null,
  days: [],
  version: 0,

  hydrate: async () => {
    if (get().ready) return;
    try {
      const raw = await AsyncStorage.getItem(KEY);
      if (raw) {
        const c = JSON.parse(raw) as Pick<PrayerState, "location" | "settings" | "days">;
        set({ location: c.location, settings: c.settings, days: c.days });
      }
    } catch {
      /* corrupt cache: ignore */
    }
  },

  /** Fetches location, settings and the next two weeks of times. Returns false when offline (cache stays in use). */
  load: async () => {
    set({ loading: true });
    try {
      const location = await locationApi.get();
      if (!location) {
        set((s) => ({ location: null, settings: null, days: [], ready: true, loading: false, error: undefined, version: s.version + 1 }));
        await AsyncStorage.removeItem(KEY);
        return true;
      }
      const from = addDays(dateKeyIn(Date.now(), location.timezone), -1);
      const [settings, range] = await Promise.all([prayerApi.settings(), prayerApi.range(from, RANGE_DAYS)]);
      set((s) => ({ location: range.location, settings, days: range.days, ready: true, loading: false, error: undefined, version: s.version + 1 }));
      await AsyncStorage.setItem(KEY, JSON.stringify({ location: range.location, settings, days: range.days }));
      return true;
    } catch (error) {
      set({ ready: true, loading: false, error });
      return false;
    }
  },

  reset: () => {
    set({ ready: false, loading: false, error: undefined, location: null, settings: null, days: [], version: 0 });
    void AsyncStorage.removeItem(KEY);
  },
}));
