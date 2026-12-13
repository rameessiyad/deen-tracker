import { useCallback, useEffect, useRef, useState } from "react";

interface Page<T, C> {
  items: T[];
  next: C | null;
}

/** "Show more" pagination: loads the first page when `deps` change, then appends pages on demand. */
export function usePaged<T, C>(fetchPage: (cursor: C | null) => Promise<Page<T, C>>, deps: readonly unknown[]) {
  const [items, setItems] = useState<T[]>([]);
  const [next, setNext] = useState<C | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const seq = useRef(0);
  const fetchRef = useRef(fetchPage);
  fetchRef.current = fetchPage;

  const load = useCallback(async (cursor: C | null, replace: boolean) => {
    const id = ++seq.current;
    setLoading(true);
    setError(null);
    try {
      const page = await fetchRef.current(cursor);
      if (id !== seq.current) return;
      setItems((prev) => (replace ? page.items : [...prev, ...page.items]));
      setNext(page.next);
    } catch (e) {
      if (id === seq.current) setError(e);
    } finally {
      if (id === seq.current) setLoading(false);
    }
  }, []);

  useEffect(() => void load(null, true), [load, JSON.stringify(deps)]);

  return {
    items,
    loading,
    error,
    hasMore: next !== null,
    loadMore: () => (next !== null ? load(next, false) : Promise.resolve()),
    reload: () => load(null, true),
  };
}
