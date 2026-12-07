"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

type Tone = "success" | "error" | "info";
type Toast = {
  id: number;
  message: string;
  tone: Tone;
  action?: { label: string; onClick: () => void };
};

type Ctx = {
  toast: (message: string, tone?: Tone, action?: Toast["action"]) => void;
};

const ToastContext = createContext<Ctx | null>(null);
let seq = 0;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const dismiss = useCallback(
    (id: number) => setToasts((all) => all.filter((t) => t.id !== id)),
    [],
  );

  const toast = useCallback<Ctx["toast"]>(
    (message, tone = "success", action) => {
      const id = ++seq;
      setToasts((all) => [...all.slice(-3), { id, message, tone, action }]);
      window.setTimeout(() => dismiss(id), action ? 7000 : 4500);
    },
    [dismiss],
  );

  const value = useMemo(() => ({ toast }), [toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-4 z-[70] flex flex-col items-center gap-2 px-4 sm:inset-x-auto sm:right-6 sm:items-end"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            role={t.tone === "error" ? "alert" : "status"}
            className={`pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium shadow-[0_12px_32px_rgba(11,43,46,0.18)] ${
              t.tone === "error"
                ? "bg-danger text-white"
                : t.tone === "info"
                  ? "bg-paper text-ink"
                  : "bg-primary text-white"
            }`}
          >
            <span className="flex-1">{t.message}</span>
            {t.action ? (
              <button
                type="button"
                onClick={() => {
                  t.action?.onClick();
                  dismiss(t.id);
                }}
                className="rounded-lg bg-secondary px-2.5 py-1 text-xs font-semibold text-white"
              >
                {t.action.label}
              </button>
            ) : null}
            <button
              type="button"
              aria-label="Dismiss"
              onClick={() => dismiss(t.id)}
              className="text-current/70 hover:text-current"
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside ToastProvider");
  return ctx.toast;
}
