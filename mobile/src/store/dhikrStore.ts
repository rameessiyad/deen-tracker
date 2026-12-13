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

/** A finished round waiting to be saved to the server (kept on the device until it succeeds). */
export interface PendingSession extends DhikrProgress {
  dhikrId: string;
  targetCount: number | null;
}

interface DhikrState {
  progress: Record<string, DhikrProgress>;
  /** Per-dhikr target chosen by the user: a number, or null for "no target". Missing = use the dhikr's default. */
  targets: Record<string, number | null>;
  pending: PendingSession[];
  hydrated: boolean;
  /** Adds one to the count synchronously and returns the new count. This is the only source of truth for counting. */
  increment: (id: string) => number;
  clear: (id: string) => void;
  setTarget: (id: string, target: number | null) => void;
  /** Moves the current count into the save queue and starts a fresh round immediately (taps are never blocked). */
  complete: (id: string, targetCount: number | null) => PendingSession | null;
  removePending: (clientId: string) => void;
}

export const useDhikrStore = create<DhikrState>()(
  persist(
    (set, get) => ({
      progress: {},
      targets: {},
      pending: [],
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
      complete: (id, targetCount) => {
        const p = get().progress[id];
        if (!p || p.count < 1) return null;
        const session: PendingSession = { ...p, dhikrId: id, targetCount };
        set((s) => {
          const { [id]: _removed, ...rest } = s.progress;
          return { progress: rest, pending: [...s.pending, session] };
        });
        return session;
      },
      removePending: (clientId) => set((s) => ({ pending: s.pending.filter((p) => p.clientId !== clientId) })),
    }),
    {
      name: "deen.dhikr.v1",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ progress: s.progress, targets: s.targets, pending: s.pending }),
      onRehydrateStorage: () => () => useDhikrStore.setState({ hydrated: true }),
    },
  ),
);
