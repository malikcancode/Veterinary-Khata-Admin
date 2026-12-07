"use client";

import { useEffect, useRef, useState } from "react";
import { invalidateAll } from "@/hooks/use-query";
import { useI18n } from "@/lib/i18n/provider";
import { useSync } from "@/lib/offline/sync-provider";
import { OfflineIcon, SyncIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";

export function SyncStatus() {
  const { t } = useI18n();
  const {
    online,
    syncing,
    items,
    pendingCount,
    failedCount,
    syncNow,
    retry,
    discardItem,
  } = useSync();
  const [open, setOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  const synced = online && !syncing && !failedCount && !pendingCount;

  async function refresh() {
    if (refreshing) return;
    setRefreshing(true);
    invalidateAll();
    await Promise.all([
      syncNow().catch(() => undefined),
      new Promise((r) => setTimeout(r, 700)),
    ]);
    setRefreshing(false);
  }

  if (synced) {
    return (
      <button
        type="button"
        onClick={() => void refresh()}
        disabled={refreshing}
        aria-label={t("common.refresh")}
        title={t("common.refresh")}
        className="inline-flex size-10 items-center justify-center rounded-md border border-neutral/15 text-ink hover:bg-surface disabled:opacity-70"
      >
        <SyncIcon className={`size-5 ${refreshing ? "animate-spin" : ""}`} />
      </button>
    );
  }

  let label = t("sync.synced");
  let tone = "border-neutral/15 text-ink";
  if (!online) {
    label = pendingCount
      ? `${t("sync.offline")} · ${t("sync.pending", { n: pendingCount })}`
      : t("sync.offline");
    tone = "border-transparent bg-primary text-white";
  } else if (syncing) {
    label = t("sync.syncing");
  } else if (failedCount) {
    label = t("sync.failed", { n: failedCount });
    tone = "border-transparent bg-danger-soft text-danger";
  } else if (pendingCount) {
    label = t("sync.pending", { n: pendingCount });
    tone = "border-transparent bg-secondary text-white";
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className={`inline-flex h-9 max-w-[52vw] items-center gap-2 truncate rounded-full border px-3 text-xs font-semibold sm:text-sm ${tone}`}
      >
        {online ? (
          <SyncIcon
            className={`size-4 shrink-0 ${syncing ? "animate-spin" : ""}`}
          />
        ) : (
          <OfflineIcon className="size-4 shrink-0" />
        )}
        <span className="truncate">{label}</span>
      </button>
      {open ? (
        <div className="absolute start-0 top-11 z-50 w-[min(22rem,calc(100vw-1.5rem))] rounded-2xl bg-paper p-4 shadow-[0_16px_40px_rgba(11,43,46,0.18)]">
          <p className="text-sm font-semibold text-ink">{t("sync.title")}</p>
          {!online ? (
            <p className="mt-1 text-xs text-ink/65">
              {t("common.offlineNotice")}
            </p>
          ) : null}
          {items.length === 0 ? (
            <p className="mt-3 text-sm text-ink/65">{t("sync.empty")}</p>
          ) : (
            <ul className="mt-3 max-h-64 space-y-2 overflow-y-auto">
              {items.map((item) => (
                <li
                  key={item.clientId}
                  className="rounded-xl border border-neutral/10 px-3 py-2 text-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-medium text-ink">{item.label}</span>
                    {item.status === "failed" ? (
                      <button
                        type="button"
                        className="shrink-0 text-xs font-semibold text-danger"
                        onClick={() => void discardItem(item.clientId)}
                      >
                        {t("sync.discard")}
                      </button>
                    ) : null}
                  </div>
                  <p className="text-xs text-ink/55">
                    {new Date(item.createdAt).toLocaleString()}
                  </p>
                  {item.error ? (
                    <p className="mt-1 text-xs font-medium text-danger">
                      {item.error}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
          <div className="mt-3 flex gap-2">
            <Button
              size="sm"
              variant="dark"
              onClick={() => void syncNow()}
              disabled={!online}
              loading={syncing}
            >
              {t("sync.syncNow")}
            </Button>
            {failedCount ? (
              <Button
                size="sm"
                variant="outline"
                onClick={() => void retry()}
                disabled={!online}
              >
                {t("sync.retryFailed")}
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
