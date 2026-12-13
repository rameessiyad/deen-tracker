import { useCallback, useRef } from "react";

/**
 * Saves the latest value per key, one request at a time. Rapid taps coalesce into ordered requests, so a slow
 * response can never overwrite a newer value, and the same value is never submitted twice in parallel.
 */
export function useQueuedSave<V>(save: (key: string, value: V) => Promise<unknown>, onError: (e: unknown, key: string) => void, onSaved?: () => void) {
  const latest = useRef(new Map<string, V>());
  const running = useRef(new Set<string>());
  const fns = useRef({ save, onError, onSaved });
  fns.current = { save, onError, onSaved };

  return useCallback((key: string, value: V) => {
    latest.current.set(key, value);
    if (running.current.has(key)) return;
    running.current.add(key);
    void (async () => {
      try {
        while (latest.current.has(key)) {
          const v = latest.current.get(key) as V;
          latest.current.delete(key);
          await fns.current.save(key, v);
        }
        fns.current.onSaved?.();
      } catch (e) {
        latest.current.delete(key);
        fns.current.onError(e, key);
      } finally {
        running.current.delete(key);
      }
    })();
  }, []);
}
