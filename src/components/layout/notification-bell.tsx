"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { notificationsApi } from "@/api";
import { invalidate, useQuery } from "@/hooks/use-query";
import { useI18n } from "@/lib/i18n/provider";
import { BellIcon } from "@/components/icons";

export function NotificationBell() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { data, refetch } = useQuery(["notifications"], () =>
    notificationsApi.list({ limit: 20 }),
  );

  // In-app alerts: refresh periodically and when the tab regains focus.
  useEffect(() => {
    const timer = window.setInterval(() => void refetch(), 60_000);
    const onFocus = () => void refetch();
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", onFocus);
    };
  }, [refetch]);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  const unread = data?.unread ?? 0;

  async function markAll() {
    await notificationsApi.markAllRead().catch(() => undefined);
    invalidate("notifications");
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={`${t("notifications.title")}${unread ? ` (${unread})` : ""}`}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="relative inline-flex size-10 items-center justify-center rounded-md border border-neutral/15 text-ink"
      >
        <BellIcon className="size-5" />
        {unread > 0 ? (
          <span className="absolute -end-1 -top-1 inline-flex min-w-5 items-center justify-center rounded-full bg-secondary px-1 text-[11px] font-bold text-white">
            {unread > 99 ? "99+" : unread}
          </span>
        ) : null}
      </button>
      {open ? (
        <div className="absolute end-0 top-12 z-50 w-[min(22rem,calc(100vw-1.5rem))] rounded-2xl bg-paper p-4 shadow-[0_16px_40px_rgba(11,43,46,0.18)]">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-sm font-semibold text-ink">
              {t("notifications.title")}
            </p>
            {unread > 0 ? (
              <button
                type="button"
                onClick={() => void markAll()}
                className="text-xs font-semibold text-secondary"
              >
                {t("notifications.markAll")}
              </button>
            ) : null}
          </div>
          {!data?.items.length ? (
            <p className="py-4 text-sm text-ink/65">
              {t("notifications.empty")}
            </p>
          ) : (
            <ul className="max-h-80 space-y-1 overflow-y-auto">
              {data.items.map((n) => (
                <li key={n.id}>
                  <Link
                    href={n.link || "/reminders"}
                    onClick={() => {
                      setOpen(false);
                      if (!n.read)
                        void notificationsApi
                          .markRead(n.id)
                          .then(() => invalidate("notifications"));
                    }}
                    className={`block rounded-xl px-3 py-2 text-sm hover:bg-surface ${n.read ? "" : "bg-secondary/10"}`}
                  >
                    <p className="font-semibold text-ink">{n.title}</p>
                    {n.body ? <p className="text-ink/70">{n.body}</p> : null}
                    <p className="mt-0.5 text-xs text-ink/50">
                      {new Date(n.createdAt).toLocaleString()}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
