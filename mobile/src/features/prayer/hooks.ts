import { useEffect, useMemo, useState } from "react";
import { AppState } from "react-native";
import { usePrayerStore } from "@/store/prayerStore";
import { dateKeyIn } from "@/utils/zoned";
import { currentAndNext, flatten } from "./times";

/** Wall-clock "now" that ticks while the app is in the foreground. */
export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    let id: ReturnType<typeof setInterval> | undefined;
    const start = () => {
      setNow(Date.now());
      id = setInterval(() => setNow(Date.now()), intervalMs);
    };
    const stop = () => id && clearInterval(id);
    start();
    const sub = AppState.addEventListener("change", (s) => {
      stop();
      if (s === "active") start();
    });
    return () => {
      stop();
      sub.remove();
    };
  }, [intervalMs]);
  return now;
}

/**
 * Current / next prayer from the cached days. Comparing absolute instants makes midnight, day changes and DST
 * correct without special cases; the location's zone only decides which calendar day is "today".
 */
export function usePrayerClock() {
  const days = usePrayerStore((s) => s.days);
  const location = usePrayerStore((s) => s.location);
  const now = useNow(1000);
  const points = useMemo(() => flatten(days), [days]);
  const { current, next } = currentAndNext(points, now);
  const tz = location?.timezone ?? "UTC";
  const today = dateKeyIn(now, tz);
  const todayTimes = days.find((d) => d.date === today)?.times ?? null;

  // Ran past the cached window (app left open for days): fetch fresh times once.
  const exhausted = days.length > 0 && !next;
  useEffect(() => {
    if (exhausted) void usePrayerStore.getState().load();
  }, [exhausted]);

  const progress = current && next ? Math.max(0, Math.min(100, ((now - current.at) / (next.at - current.at)) * 100)) : 0;
  return { now, today, tz, current, next, todayTimes, progress, msToNext: next ? next.at - now : 0 };
}
