"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { invalidateAll } from "@/hooks/use-query";
import {
  discard,
  flushOutbox,
  listOutbox,
  retryFailed,
  subscribeOutbox,
  type OutboxItem,
} from "./outbox";

type SyncState = {
  online: boolean;
  syncing: boolean;
  items: OutboxItem[];
  pendingCount: number;
  failedCount: number;
  syncNow: () => Promise<void>;
  retry: () => Promise<void>;
  discardItem: (clientId: string) => Promise<void>;
};

const SyncContext = createContext<SyncState | null>(null);

function subscribeOnline(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

export function SyncProvider({ children }: { children: ReactNode }) {
  const online = useSyncExternalStore(subscribeOnline, () => navigator.onLine, () => true);
  const [syncing, setSyncing] = useState(false);
  const [items, setItems] = useState<OutboxItem[]>([]);

  const reload = useCallback(async () => {
    const next = await listOutbox();
    setItems(next);
  }, []);

  const syncNow = useCallback(async () => {
    if (typeof navigator !== "undefined" && !navigator.onLine) return;
    setSyncing(true);
    try {
      const result = await flushOutbox();
      if (result.synced > 0) invalidateAll();
    } finally {
      setSyncing(false);
      await reload();
    }
  }, [reload]);

  useEffect(() => {
    void listOutbox()
      .then((initial) => setItems(initial))
      .then(() => syncNow());
    const unsubscribe = subscribeOutbox(() => void reload());
    const goOnline = () => void syncNow();
    window.addEventListener("online", goOnline);
    const timer = window.setInterval(() => void syncNow(), 60_000);
    return () => {
      unsubscribe();
      window.removeEventListener("online", goOnline);
      window.clearInterval(timer);
    };
  }, [reload, syncNow]);

  const value = useMemo<SyncState>(
    () => ({
      online,
      syncing,
      items,
      pendingCount: items.filter((i) => i.status === "pending").length,
      failedCount: items.filter((i) => i.status === "failed").length,
      syncNow,
      retry: async () => {
        setSyncing(true);
        try {
          const result = await retryFailed();
          if (result.synced > 0) invalidateAll();
        } finally {
          setSyncing(false);
        }
      },
      discardItem: discard,
    }),
    [online, syncing, items, syncNow],
  );

  return <SyncContext.Provider value={value}>{children}</SyncContext.Provider>;
}

export function useSync() {
  const ctx = useContext(SyncContext);
  if (!ctx) throw new Error("useSync must be used inside SyncProvider");
  return ctx;
}
