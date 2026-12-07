"use client";

// This hook is memoized by hand (refs + useCallback) and opted out of the React
// Compiler with "use no memo"; the compiler-skip notice below is expected.
/* eslint-disable react-hooks/preserve-manual-memoization */

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Small data-fetching hook: keyed in-memory cache (instant back-navigation),
 * background revalidation, and tag-based invalidation after mutations.
 * Tags are the first segment of the key, e.g. ["animals", filters].
 */
type Entry = { data: unknown; at: number };
const cache = new Map<string, Entry>();
const subscribers = new Set<(tags: string[] | "all") => void>();

export function invalidate(...tags: string[]) {
  for (const key of [...cache.keys()]) {
    if (tags.some((t) => key.startsWith(`["${t}"`))) cache.delete(key);
  }
  subscribers.forEach((fn) => fn(tags));
}

export function invalidateAll() {
  cache.clear();
  subscribers.forEach((fn) => fn("all"));
}

export function clearQueryCache() {
  cache.clear();
}

export type QueryState<T> = {
  data: T | undefined;
  error: Error | null;
  loading: boolean;
  refreshing: boolean;
  refetch: () => Promise<void>;
  setData: (updater: (current: T | undefined) => T | undefined) => void;
};

export function useQuery<T>(
  key: readonly unknown[],
  fetcher: (signal: AbortSignal) => Promise<T>,
  options: { enabled?: boolean } = {},
): QueryState<T> {
  // Low-level hook built on refs + manual memoization; keep it out of the compiler.
  "use no memo";
  const enabled = options.enabled ?? true;
  const cacheKey = JSON.stringify(key);
  const tag = String(key[0]);
  const cached = cache.get(cacheKey);

  const [data, setDataState] = useState<T | undefined>(cached?.data as T | undefined);
  const [error, setError] = useState<Error | null>(null);
  const [loading, setLoading] = useState(enabled && !cached);
  const [refreshing, setRefreshing] = useState(false);
  const fetcherRef = useRef(fetcher);
  useEffect(() => {
    fetcherRef.current = fetcher;
  });
  const controllerRef = useRef<AbortController | null>(null);

  // When the key changes, show that key's cached value (if any) immediately.
  const trackKey = `${enabled}:${cacheKey}`;
  const [activeKey, setActiveKey] = useState(trackKey);
  if (activeKey !== trackKey) {
    setActiveKey(trackKey);
    setDataState(cache.get(cacheKey)?.data as T | undefined);
    setError(null);
    setLoading(enabled && !cache.has(cacheKey));
  }

  const execute = useCallback(
    (controller: AbortController) =>
      fetcherRef.current(controller.signal).then(
        (result) => {
          if (controller.signal.aborted) return;
          cache.set(cacheKey, { data: result, at: Date.now() });
          setDataState(result);
          setError(null);
          setLoading(false);
          setRefreshing(false);
        },
        (err: Error) => {
          if (err.name === "AbortError" || controller.signal.aborted) return;
          setError(err);
          setLoading(false);
          setRefreshing(false);
        },
      ),
    [cacheKey],
  );

  /** Re-fetch on demand (invalidation, reconnect, retry buttons). */
  const refetch = useCallback(async () => {
    if (!enabled) return;
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    if (cache.has(cacheKey)) setRefreshing(true);
    else setLoading(true);
    await execute(controller);
  }, [cacheKey, enabled, execute]);

  // Initial / key-change fetch. Loading state for this case is set during render above.
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    controllerRef.current = controller;
    void execute(controller);
    return () => controller.abort();
  }, [enabled, execute]);

  useEffect(() => {
    const onInvalidate = (tags: string[] | "all") => {
      if (tags === "all" || tags.includes(tag)) void refetch();
    };
    subscribers.add(onInvalidate);
    const onOnline = () => void refetch();
    window.addEventListener("online", onOnline);
    return () => {
      subscribers.delete(onInvalidate);
      window.removeEventListener("online", onOnline);
    };
  }, [refetch, tag]);

  const setData = useCallback(
    (updater: (current: T | undefined) => T | undefined) => {
      setDataState((current) => {
        const next = updater(current);
        cache.set(cacheKey, { data: next, at: Date.now() });
        return next;
      });
    },
    [cacheKey],
  );

  return { data, error, loading, refreshing, refetch, setData };
}
