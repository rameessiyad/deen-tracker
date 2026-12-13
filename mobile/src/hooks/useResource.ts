import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";

interface State<T> {
  data?: T;
  error?: unknown;
  loading: boolean;
}

/**
 * Loads data for a screen. Changing `deps` (e.g. the selected date) shows the loading state; coming back to the
 * screen refreshes silently so the last data stays visible instead of flashing a spinner.
 */
export function useResource<T>(fetcher: () => Promise<T>, deps: readonly unknown[]) {
  const [state, setState] = useState<State<T>>({ loading: true });
  const seq = useRef(0);
  const lastKey = useRef<string | null>(null);
  const key = JSON.stringify(deps);

  const load = useCallback(
    (silent: boolean) => {
      const id = ++seq.current;
      if (!silent) setState({ loading: true });
      fetcher()
        .then((data) => id === seq.current && setState({ data, loading: false }))
        .catch((error: unknown) => id === seq.current && setState((s) => ({ data: silent ? s.data : undefined, error, loading: false })));
    },
    [key],
  );

  useFocusEffect(
    useCallback(() => {
      const silent = lastKey.current === key;
      lastKey.current = key;
      load(silent);
    }, [key, load]),
  );

  const setData = useCallback((updater: (prev: T) => T) => setState((s) => (s.data === undefined ? s : { ...s, data: updater(s.data) })), []);
  return { ...state, reload: useCallback(() => load(false), [load]), refresh: useCallback(() => load(true), [load]), setData };
}
