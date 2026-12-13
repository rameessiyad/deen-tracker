import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Crypto from "expo-crypto";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { localDateKey } from "@/utils/date";

/** An unsaved counting session. `clientId` makes the eventual save idempotent, even if it is retried. */
export interface DhikrProgress {
  count: number;
  clientId: string;
  date: string;
}

interface DhikrState {
  progress: Record<string, DhikrProgress>;
  /** Per-dhikr target chosen by the user: a number, or null for "no target". Missing = use the dhikr's default. */
  targets: Record<string, number | null>;
  hydrated: boolean;
  increment: (id: string) => number;
  clear: (id: string) => void;
  setTarget: (id: string, target: number | null) => void;
}

export const useDhikrStore = create<DhikrState>()(
  persist(
    (set, get) => ({
      progress: {},
      targets: {},
      hydrated: false,
      increment: (id) => {
        const cur = get().progress[id] ?? { count: 0, clientId: Crypto.randomUUID(), date: localDateKey() };
        const next = { ...cur, count: cur.count + 1 };
        set((s) => ({ progress: { ...s.progress, [id]: next } }));
        return next.count;
      },
      clear: (id) =>
        set((s) => {
          const { [id]: _removed, ...rest } = s.progress;
          return { progress: rest };
        }),
      setTarget: (id, target) => set((s) => ({ targets: { ...s.targets, [id]: target } })),
    }),
    {
      name: "deen.dhikr.v1",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ progress: s.progress, targets: s.targets }),
      onRehydrateStorage: () => () => useDhikrStore.setState({ hydrated: true }),
    },
  ),
);
