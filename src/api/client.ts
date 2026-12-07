import { enqueue, newClientId, TEMP_PREFIX, type OutboxKind } from "@/lib/offline/outbox";
import type { Queued } from "@/types/api";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: Array<{ path: string; message: string }>,
  ) {
    super(message);
    this.name = "ApiError";
  }

  /** Field-level messages keyed by field path, for forms. */
  get fieldErrors(): Record<string, string> {
    return Object.fromEntries((this.details ?? []).map((d) => [d.path, d.message]));
  }
}

export class NetworkError extends Error {
  constructor() {
    super("You are offline. Check the connection and try again.");
    this.name = "NetworkError";
  }
}

type Query = Record<string, string | number | boolean | null | undefined>;

export type RequestOptions = {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  query?: Query;
  signal?: AbortSignal;
  /** Raw FormData upload (no JSON encoding). */
  form?: FormData;
};

let unauthorizedHandler: (() => void) | null = null;

/** Registered by the app shell: clears local state and returns to sign-in. */
export function onUnauthorized(handler: () => void) {
  unauthorizedHandler = handler;
}

export function buildUrl(path: string, query?: Query) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== "") params.set(key, String(value));
  }
  const qs = params.toString();
  return `/api${path}${qs ? `?${qs}` : ""}`;
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, query, signal, form } = options;
  let res: Response;
  try {
    res = await fetch(buildUrl(path, query), {
      method,
      signal,
      credentials: "same-origin",
      headers: form ? undefined : body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: form ?? (body !== undefined ? JSON.stringify(body) : undefined),
    });
  } catch (error) {
    if ((error as Error).name === "AbortError") throw error;
    throw new NetworkError();
  }

  if (res.status === 401 && !path.startsWith("/auth/login")) {
    unauthorizedHandler?.();
  }
  if (res.status === 204) return undefined as T;

  const data = (await res.json().catch(() => null)) as
    | (T & { error?: { message?: string; details?: Array<{ path: string; message: string }> } })
    | null;
  if (!res.ok) {
    throw new ApiError(
      res.status,
      data?.error?.message ?? `Request failed (${res.status})`,
      data?.error?.details,
    );
  }
  return data as T;
}

const containsTempId = (value: unknown) =>
  value !== undefined && JSON.stringify(value).includes(`"${TEMP_PREFIX}`);

export type QueueOptions = { label: string; kind: OutboxKind; createsTempId?: boolean };

/**
 * A mutation that works offline. When there is no connection (or the payload
 * references a record still waiting to sync) it is stored in the outbox and a
 * `Queued` marker is returned instead of the server response.
 */
export async function mutate<T>(
  path: string,
  method: "POST" | "PATCH" | "DELETE",
  body: Record<string, unknown> | undefined,
  queue: QueueOptions,
): Promise<T | Queued> {
  const clientId = newClientId();
  const payload = method === "POST" && body ? { ...body, clientId } : body;
  const tempId = queue.createsTempId ? `${TEMP_PREFIX}${clientId}` : "";

  const offline = typeof navigator !== "undefined" && navigator.onLine === false;
  const dependsOnQueued = containsTempId(payload) || path.includes(TEMP_PREFIX);

  if (!offline && !dependsOnQueued) {
    try {
      return await request<T>(path, { method, body: payload });
    } catch (error) {
      if (!(error instanceof NetworkError)) throw error;
    }
  }
  await enqueue({
    clientId,
    method,
    path,
    body: payload,
    label: queue.label,
    kind: queue.kind,
    tempId: tempId || undefined,
  });
  return { queued: true, clientId, tempId };
}

export function isQueued(value: unknown): value is Queued {
  return Boolean(value && typeof value === "object" && (value as Queued).queued === true);
}

export function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return "Something went wrong";
}
