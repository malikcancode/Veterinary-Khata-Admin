"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Button } from "./button";
import { AnimatedValue } from "./count-up";
import { VetLoader } from "./vet-loader";

export function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`surface-card rounded-[1.25rem] p-5 ${className}`}>
      {children}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  tone = "default",
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  tone?: "default" | "alert";
}) {
  return (
    <Card>
      <p className="text-sm text-ink/65">{label}</p>
      <p
        className={`mt-2 text-3xl font-semibold tabular-nums ${tone === "alert" ? "text-danger" : "text-primary"}`}
      >
        <AnimatedValue>{value}</AnimatedValue>
      </p>
      {hint ? <div className="mt-2 text-sm text-ink/65">{hint}</div> : null}
    </Card>
  );
}

export function LoadingBlock({
  label,
  className = "",
  size = "page",
}: {
  label?: string;
  className?: string;
  size?: "page" | "section";
}) {
  return <VetLoader label={label} size={size} className={className} />;
}

export function SkeletonRows({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-hidden="true">
      {Array.from({ length: rows }, (_, i) => (
        <div
          key={i}
          className="h-14 animate-pulse rounded-2xl bg-mint-soft/70"
        />
      ))}
    </div>
  );
}

export function ErrorState({
  error,
  onRetry,
}: {
  error: Error;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-xl border border-danger/25 bg-danger-soft px-4 py-4 text-sm text-danger">
      <p className="font-medium">{error.message}</p>
      {onRetry ? (
        <Button size="sm" variant="outline" onClick={onRetry}>
          Try again
        </Button>
      ) : null}
    </div>
  );
}

export function EmptyState({
  children,
  action,
}: {
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-neutral/20 px-6 py-10 text-center text-sm text-ink/65">
      <p className="max-w-[44ch]">{children}</p>
      {action}
    </div>
  );
}

export function Badge({
  children,
  tone = "muted",
}: {
  children: ReactNode;
  tone?: "muted" | "dark" | "accent" | "danger" | "success";
}) {
  const tones = {
    muted: "bg-surface text-ink",
    dark: "bg-primary text-white",
    accent: "bg-secondary text-white",
    danger: "bg-danger-soft text-danger",
    success: "bg-ok-soft text-ok",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className={`m-auto w-[calc(100%-2rem)] ${wide ? "max-w-2xl" : "max-w-lg"} rounded-2xl bg-paper p-0 text-ink backdrop:bg-primary/50`}
    >
      {open ? (
        <div className="max-h-[85dvh] overflow-y-auto p-5 sm:p-6">
          <div className="mb-4 flex items-start justify-between gap-3">
            <h2 className="text-lg font-semibold text-ink">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="inline-flex size-8 items-center justify-center rounded-full bg-surface text-lg leading-none"
            >
              ×
            </button>
          </div>
          {children}
        </div>
      ) : null}
    </dialog>
  );
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel = "Cancel",
  busy,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  message: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  busy?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <p className="text-sm leading-6 text-ink/80">{message}</p>
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="outline" onClick={onClose} disabled={busy}>
          {cancelLabel}
        </Button>
        <Button variant="danger" onClick={onConfirm} loading={busy}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: Array<{ value: T; label: ReactNode; count?: number }>;
  onChange: (value: T) => void;
  label: string;
}) {
  return (
    <div role="tablist" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          type="button"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold ${
            value === o.value
              ? "bg-secondary text-white"
              : "bg-paper text-ink shadow-[0_4px_12px_rgba(11,43,46,0.05)]"
          }`}
        >
          {o.label}
          {o.count !== undefined ? (
            <span
              className={`rounded-full px-1.5 text-xs ${value === o.value ? "bg-ink/10" : "bg-surface"}`}
            >
              {o.count}
            </span>
          ) : null}
        </button>
      ))}
    </div>
  );
}
