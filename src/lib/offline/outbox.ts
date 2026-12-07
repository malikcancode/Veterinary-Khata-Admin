/**
 * Offline outbox. Mutations made without a connection are stored on the
 * device and replayed in order when the connection returns. Every queued
 * request carries a `clientId`, so the API treats a replay as idempotent.
 * Animals created offline get a temporary id (`tmp-…`) that later queued
 * records can reference; it is swapped for the real id during replay.
 */
import { idbDelete, idbGetAll, idbPut, STORES } from "./idb";

export type OutboxKind = "animal" | "health" | "breeding" | "milk" | "reminder" | "other";

export type OutboxItem = {
  clientId: string;
  method: "POST" | "PATCH" | "DELETE";
  path: string;
  body?: unknown;
  label: string;
  kind: OutboxKind;
  tempId?: string;
  createdAt: number;
  status: "pending" | "failed";
  error?: string;
};

type IdMapping = { tempId: string; realId: string };

export const TEMP_PREFIX = "tmp-";

type Listener = () => void;
const listeners = new Set<Listener>();
let flushing: Promise<FlushResult> | null = null;

export type FlushResult = { synced: number; failed: number; remaining: number };

function emit() {
  listeners.forEach((l) => l());
}

export function subscribeOutbox(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function newClientId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

export async function listOutbox(): Promise<OutboxItem[]> {
  try {
    const items = await idbGetAll<OutboxItem>(STORES.outbox);
    return items.sort((a, b) => a.createdAt - b.createdAt);
  } catch {
    return [];
  }
}

export async function enqueue(item: Omit<OutboxItem, "createdAt" | "status">) {
  await idbPut<OutboxItem>(STORES.outbox, { ...item, createdAt: Date.now(), status: "pending" });
  emit();
}

export async function discard(clientId: string) {
  await idbDelete(STORES.outbox, clientId);
  emit();
}

export async function retryFailed() {
  const items = await listOutbox();
  await Promise.all(
    items
      .filter((i) => i.status === "failed")
      .map((i) => idbPut<OutboxItem>(STORES.outbox, { ...i, status: "pending", error: undefined })),
  );
  emit();
  return flushOutbox();
}

function swapTempIds(value: unknown, map: Map<string, string>): unknown {
  if (map.size === 0 || value === undefined) return value;
  const json = JSON.stringify(value).replace(/"(tmp-[\w-]+)"/g, (m, id: string) =>
    map.has(id) ? `"${map.get(id)}"` : m,
  );
  return JSON.parse(json);
}

function swapPath(path: string, map: Map<string, string>) {
  return path.replace(/tmp-[\w-]+/g, (id) => map.get(id) ?? id);
}

async function readError(res: Response) {
  try {
    const data = (await res.json()) as { error?: { message?: string } };
    return data.error?.message ?? `Request failed (${res.status})`;
  } catch {
    return `Request failed (${res.status})`;
  }
}

export function flushOutbox(): Promise<FlushResult> {
  flushing ??= (async () => {
    let synced = 0;
    let failed = 0;
    try {
      const mappings = await idbGetAll<IdMapping>(STORES.idMap).catch(() => []);
      const map = new Map(mappings.map((m) => [m.tempId, m.realId]));
      const items = (await listOutbox()).filter((i) => i.status === "pending");

      for (const item of items) {
        let res: Response;
        try {
          res = await fetch(`/api${swapPath(item.path, map)}`, {
            method: item.method,
            credentials: "same-origin",
            headers: item.body !== undefined ? { "Content-Type": "application/json" } : undefined,
            body: item.body !== undefined ? JSON.stringify(swapTempIds(item.body, map)) : undefined,
          });
        } catch {
          break; // still offline: keep order, try again later
        }
        if (res.ok) {
          if (item.tempId) {
            const data = (await res.clone().json().catch(() => null)) as
              | { animal?: { id: string }; record?: { id: string }; reminder?: { id: string } }
              | null;
            const realId = data?.animal?.id ?? data?.record?.id ?? data?.reminder?.id;
            if (realId) {
              map.set(item.tempId, realId);
              await idbPut<IdMapping>(STORES.idMap, { tempId: item.tempId, realId });
            }
          }
          await idbDelete(STORES.outbox, item.clientId);
          synced += 1;
          emit();
          continue;
        }
        if (res.status === 401 || res.status >= 500 || res.status === 408 || res.status === 429) {
          break; // not the record's fault: retry later
        }
        // 4xx: the record itself was rejected; keep it for the owner to review.
        await idbPut<OutboxItem>(STORES.outbox, { ...item, status: "failed", error: await readError(res) });
        failed += 1;
        emit();
      }
    } finally {
      flushing = null;
    }
    const remaining = (await listOutbox()).length;
    return { synced, failed, remaining };
  })();
  return flushing;
}
