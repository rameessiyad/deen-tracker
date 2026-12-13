import { useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { addDays, localDateKey } from "@/utils/date";

/** The device's current local day; updates when a new day begins while the app is open or returns to the foreground. */
export function useToday(): string {
  const [today, setToday] = useState(localDateKey());
  useEffect(() => {
    const check = () => setToday(localDateKey());
    const sub = AppState.addEventListener("change", (s) => s === "active" && check());
    const id = setInterval(check, 30_000);
    return () => {
      sub.remove();
      clearInterval(id);
    };
  }, []);
  return today;
}

/** Selected tracking day. Follows "today" across midnight when the user is looking at today. */
export function useSelectedDate(initial?: string) {
  const today = useToday();
  const [date, setDate] = useState(initial ?? today);
  const prevToday = useRef(today);
  useEffect(() => {
    if (prevToday.current !== today) {
      setDate((d) => (d === prevToday.current ? today : d));
      prevToday.current = today;
    }
  }, [today]);
  return {
    today,
    date,
    setDate,
    isToday: date === today,
    canGoNext: date < today,
    prev: () => setDate((d) => addDays(d, -1)),
    next: () => setDate((d) => (d < today ? addDays(d, 1) : d)),
    goToToday: () => setDate(today),
  };
}
