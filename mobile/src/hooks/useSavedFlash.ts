import { useCallback, useEffect, useRef, useState } from "react";

/** `saved` turns true for a moment after `flash()`; used for "Saved" feedback. */
export function useSavedFlash(ms = 1400) {
  const [saved, setSaved] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flash = useCallback(() => {
    setSaved(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setSaved(false), ms);
  }, [ms]);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);
  return { saved, flash };
}
